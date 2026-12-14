package expo.modules.apkupdater

import android.content.Intent
import android.net.Uri
import android.os.Build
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
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        val intent = Intent(
          Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
          Uri.parse("package:${context.packageName}"),
        ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
      }
    }

    AsyncFunction("downloadAndInstall") { url: String, promise: Promise ->
      thread(name = "apk-updater") {
        try {
          val file = download(url)
          install(file)
          promise.resolve(null)
        } catch (e: Exception) {
          promise.reject("ERR_APK_UPDATE", e.message ?: e.javaClass.simpleName, e)
        }
      }
    }
  }

  private fun download(address: String): File {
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

  private fun install(file: File) {
    val uri = FileProvider.getUriForFile(context, "${context.packageName}.apkupdater", file)
    val intent = Intent(Intent.ACTION_VIEW)
      .setDataAndType(uri, "application/vnd.android.package-archive")
      .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
    context.startActivity(intent)
  }
}
