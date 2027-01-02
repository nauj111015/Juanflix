package expo.modules.apkupdater

import android.app.DownloadManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.Settings
import androidx.core.content.FileProvider
import expo.modules.kotlin.Promise
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

/**
 * JuanFlix updates itself: downloads the new APK and hands it to Android's
 * installer, which asks the user to confirm. Android lets no app outside the
 * Play Store install without that tap.
 *
 * The APK comes through Android's download service, not an HTTP read of our
 * own: the service keeps going with the screen locked or the app in the
 * background, resumes after a dropped connection, and shows its progress in
 * the notification shade. Our own read stopped when the phone locked and
 * started again from 0.
 */
class ApkUpdaterModule : Module() {
  private val context
    get() = requireNotNull(appContext.reactContext)

  override fun definition() = ModuleDefinition {
    Name("ApkUpdater")
    Events("onProgress")

    /** Whether Android lets this app open the installer (Android 8+ asks once). */
    Function("canInstall") {
      Build.VERSION.SDK_INT < Build.VERSION_CODES.O ||
        context.packageManager.canRequestPackageInstalls()
    }

    /** Opens the "install unknown apps" switch for this app. */
    Function("openInstallPermission") {
      // Fire OS has no per-app screen for this: its switch lives under the
      // developer options, and the general settings are the last resort.
      val screens = buildList {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          add(
            Intent(
              Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
              Uri.parse("package:${context.packageName}"),
            )
          )
        }
        add(Intent(Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS))
        add(Intent(Settings.ACTION_SETTINGS))
      }
      for (screen in screens) {
        screen.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        if (screen.resolveActivity(context.packageManager) == null) continue
        try {
          context.startActivity(screen)
          return@Function true
        } catch (e: Exception) {
          // The next screen.
        }
      }
      false
    }

    AsyncFunction("downloadAndInstall") { url: String, promise: Promise ->
      thread(name = "apk-updater") {
        try {
          val file = try {
            download(url)
          } catch (e: DownloadServiceMissing) {
            downloadDirect(url)
          }
          installWhenInFront(file)
          promise.resolve(null)
        } catch (e: Exception) {
          promise.reject("ERR_APK_UPDATE", e.message ?: e.javaClass.simpleName, e)
        }
      }
    }

    // Android 10+ refuses to open the installer from the background: an update
    // that finished while the app was behind opens it when the app is back.
    OnActivityEntersBackground { inFront = false }

    OnActivityEntersForeground {
      inFront = true
      val file = pendingInstall ?: return@OnActivityEntersForeground
      pendingInstall = null
      try {
        install(file)
      } catch (e: Exception) {
        // No installer: nothing to open, the prompt asks again next launch.
      }
    }
  }

  @Volatile private var pendingInstall: File? = null

  // Created while the app is on screen; the update prompt's own dialog window
  // takes the focus, so window focus would not tell.
  @Volatile private var inFront = true

  private class DownloadServiceMissing : Exception()

  private val downloads
    get() = context.getSystemService(Context.DOWNLOAD_SERVICE) as? DownloadManager
      ?: throw DownloadServiceMissing()

  private val prefs
    get() = context.getSharedPreferences("apk-updater", Context.MODE_PRIVATE)

  private fun download(address: String): File {
    // No app storage the service can write to: the in-app read instead.
    val dir = context.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS)
      ?: throw DownloadServiceMissing()
    val name = "juanflix-" + address.hashCode().toUInt().toString(16) + ".apk"
    val target = File(dir, name)

    // The same release asked again (the app was closed mid-download): follow
    // the download Android already has instead of starting over.
    var id = prefs.getLong("id", -1L)
    val known = id >= 0 && prefs.getString("url", null) == address && status(id) != null
    if (!known) {
      if (id >= 0) downloads.remove(id)
      dir.listFiles()?.forEach { it.delete() }
      val request = DownloadManager.Request(Uri.parse(address))
        .setTitle("JuanFlix")
        .setDescription("Actualización")
        .setMimeType("application/vnd.android.package-archive")
        .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE)
        .setAllowedOverMetered(true)
        .setAllowedOverRoaming(true)
        .setDestinationInExternalFilesDir(context, Environment.DIRECTORY_DOWNLOADS, name)
      id = try {
        downloads.enqueue(request)
      } catch (e: IllegalArgumentException) {
        // The system's download app is disabled.
        throw DownloadServiceMissing()
      }
      prefs.edit().putLong("id", id).putString("url", address).apply()
    }

    var lastPercent = -1
    while (true) {
      val state = status(id) ?: throw IllegalStateException("the download was cancelled")
      when (state.status) {
        DownloadManager.STATUS_SUCCESSFUL -> {
          sendEvent("onProgress", mapOf("percent" to 100))
          prefs.edit().clear().apply()
          if (!target.exists()) throw IllegalStateException("could not save the update")
          return target
        }
        DownloadManager.STATUS_FAILED -> {
          downloads.remove(id)
          prefs.edit().clear().apply()
          throw IllegalStateException("download failed (${state.reason})")
        }
      }
      if (state.total > 0) {
        val percent = (state.done * 100 / state.total).toInt()
        if (percent != lastPercent) {
          lastPercent = percent
          sendEvent("onProgress", mapOf("percent" to percent))
        }
      }
      Thread.sleep(PROGRESS_POLL_MS)
    }
  }

  private class State(val status: Int, val reason: Int, val done: Long, val total: Long)

  /** The download's state, or null when Android no longer has it. */
  private fun status(id: Long): State? =
    downloads.query(DownloadManager.Query().setFilterById(id))?.use { c ->
      if (!c.moveToFirst()) return@use null
      State(
        c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS)),
        c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_REASON)),
        c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR)),
        c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES)),
      )
    }

  /**
   * The old in-app read, kept for a device whose download service is off or
   * missing (some TV boxes): it stops when the screen locks.
   */
  private fun downloadDirect(address: String): File {
    val dir = File(context.cacheDir, "apk-updates").apply { mkdirs() }
    dir.listFiles()?.forEach { it.delete() }
    val target = File(dir, "juanflix.apk")
    val part = File(dir, "juanflix.apk.part")

    fun open(url: URL) = (url.openConnection() as HttpURLConnection).apply {
      instanceFollowRedirects = false
      connectTimeout = 20_000
      readTimeout = 60_000
    }

    // GitHub answers with redirects to its file host: followed by hand, a few.
    var url = URL(address)
    var connection = open(url)
    var hops = 0
    while (connection.responseCode in 300..399 && hops < 5) {
      val next = connection.getHeaderField("Location")
        ?: throw IllegalStateException("redirect without a location")
      connection.disconnect()
      url = URL(url, next)
      connection = open(url)
      hops++
    }
    val code = connection.responseCode
    if (code !in 200..299) throw IllegalStateException("HTTP $code")

    val total = connection.contentLengthLong
    var done = 0L
    var lastPercent = -1
    connection.inputStream.use { input ->
      part.outputStream().use { output ->
        val buffer = ByteArray(64 * 1024)
        while (true) {
          val read = input.read(buffer)
          if (read < 0) break
          output.write(buffer, 0, read)
          done += read
          if (total > 0) {
            val percent = (done * 100 / total).toInt()
            if (percent != lastPercent) {
              lastPercent = percent
              sendEvent("onProgress", mapOf("percent" to percent))
            }
          }
        }
      }
    }
    connection.disconnect()
    if (total > 0 && done != total) throw IllegalStateException("incomplete download")
    if (!part.renameTo(target)) throw IllegalStateException("could not save the update")
    return target
  }

  private fun installWhenInFront(file: File) {
    if (inFront) install(file)
    else pendingInstall = file
  }

  private fun install(file: File) {
    val uri = FileProvider.getUriForFile(context, "${context.packageName}.apkupdater", file)
    // The installer action first: Fire OS ignores a plain "view" of an APK.
    @Suppress("DEPRECATION")
    val candidates = listOf(
      Intent(Intent.ACTION_INSTALL_PACKAGE)
        .setDataAndType(uri, "application/vnd.android.package-archive")
        .putExtra(Intent.EXTRA_NOT_UNKNOWN_SOURCE, true),
      Intent(Intent.ACTION_VIEW)
        .setDataAndType(uri, "application/vnd.android.package-archive"),
    )
    for (intent in candidates) {
      intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
      if (intent.resolveActivity(context.packageManager) == null) continue
      context.startActivity(intent)
      return
    }
    throw IllegalStateException("no installer on this device")
  }

  private companion object {
    const val PROGRESS_POLL_MS = 500L
  }
}
