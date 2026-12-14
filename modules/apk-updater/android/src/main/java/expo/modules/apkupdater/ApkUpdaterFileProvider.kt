package expo.modules.apkupdater

import androidx.core.content.FileProvider

/** A provider of its own, so it cannot clash with another library's. */
class ApkUpdaterFileProvider : FileProvider()
