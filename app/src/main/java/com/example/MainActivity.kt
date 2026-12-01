package com.example

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Bundle
import android.view.ViewGroup
import android.webkit.GeolocationPermissions
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Scaffold
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import com.example.ui.theme.MyApplicationTheme

import android.content.ContentValues
import android.content.Context
import android.os.Build
import android.os.Environment
import android.print.PrintAttributes
import android.print.PrintManager
import android.provider.MediaStore
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.PermissionRequest
import android.widget.Toast
import androidx.core.content.FileProvider
import java.io.File
import java.io.FileOutputStream
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class AndroidBridge(private val activity: Activity, private val webView: WebView) {
  @JavascriptInterface
  fun saveFile(filename: String, base64Data: String, mimeType: String): Boolean {
    return try {
      val bytes = Base64.decode(base64Data, Base64.DEFAULT)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        val resolver = activity.contentResolver
        val contentValues = ContentValues().apply {
          put(MediaStore.MediaColumns.DISPLAY_NAME, filename)
          put(MediaStore.MediaColumns.MIME_TYPE, mimeType)
          put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS)
        }
        val uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, contentValues)
        if (uri != null) {
          resolver.openOutputStream(uri)?.use { outputStream ->
            outputStream.write(bytes)
          }
          activity.runOnUiThread {
            Toast.makeText(activity, "📄 Guardado en Descargas:\n$filename", Toast.LENGTH_LONG).show()
          }
          return true
        }
      }

      val downloadsDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
      if (!downloadsDir.exists()) downloadsDir.mkdirs()
      val file = File(downloadsDir, filename)
      FileOutputStream(file).use { it.write(bytes) }
      activity.runOnUiThread {
        Toast.makeText(activity, "📄 Guardado en Descargas:\n$filename", Toast.LENGTH_LONG).show()
      }
      true
    } catch (e: Exception) {
      e.printStackTrace()
      activity.runOnUiThread {
        Toast.makeText(activity, "Error al guardar archivo: ${e.message}", Toast.LENGTH_SHORT).show()
      }
      false
    }
  }

  @JavascriptInterface
  fun printDocument() {
    activity.runOnUiThread {
      try {
        val printManager = activity.getSystemService(Context.PRINT_SERVICE) as? PrintManager
        val printAdapter = webView.createPrintDocumentAdapter("Inspecciones_ARQ_3D_Ficha")
        val jobName = "Inspecciones_ARQ_3D_Ficha"
        printManager?.print(jobName, printAdapter, PrintAttributes.Builder().build())
      } catch (e: Exception) {
        Toast.makeText(activity, "Error al abrir servicio de impresión: ${e.message}", Toast.LENGTH_SHORT).show()
      }
    }
  }
}

class MainActivity : ComponentActivity() {

  private var fileChooserCallback: ValueCallback<Array<Uri>>? = null
  private var pendingCameraPhotoUri: Uri? = null

  private val fileChooserLauncher = registerForActivityResult(
    ActivityResultContracts.StartActivityForResult()
  ) { result ->
    if (result.resultCode == Activity.RESULT_OK) {
      val data: Intent? = result.data
      val results: Array<Uri>? = when {
        data?.data != null -> arrayOf(data.data!!)
        data?.clipData != null -> {
          val clip = data.clipData!!
          Array(clip.itemCount) { i -> clip.getItemAt(i).uri }
        }
        pendingCameraPhotoUri != null -> arrayOf(pendingCameraPhotoUri!!)
        else -> null
      }
      fileChooserCallback?.onReceiveValue(results)
    } else {
      fileChooserCallback?.onReceiveValue(null)
    }
    fileChooserCallback = null
    pendingCameraPhotoUri = null
  }

  private fun createCameraOutputUri(): Uri? {
    return try {
      val dir = File(cacheDir, "camera_photos")
      if (!dir.exists()) dir.mkdirs()
      val timeStamp = SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(Date())
      val imageFile = File(dir, "ARQ3D_${timeStamp}.jpg")
      FileProvider.getUriForFile(this, "${applicationContext.packageName}.fileprovider", imageFile)
    } catch (e: Exception) {
      e.printStackTrace()
      null
    }
  }

  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableEdgeToEdge()
    setContent {
      MyApplicationTheme {
        MainScreen(
          activity = this,
          onOpenFileChooser = { intent, isCapture, callback ->
            fileChooserCallback = callback
            pendingCameraPhotoUri = null

            if (isCapture) {
              val hasCameraPerm = ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.CAMERA
              ) == PackageManager.PERMISSION_GRANTED

              if (!hasCameraPerm) {
                Toast.makeText(
                  this,
                  "No se ha concedido permiso para usar la cámara. Puede tomar la foto desde la galería o habilitar el permiso en la configuración.",
                  Toast.LENGTH_LONG
                ).show()
                fileChooserLauncher.launch(intent)
                return@MainScreen
              }

              val photoUri = createCameraOutputUri()
              val cameraIntent = Intent(MediaStore.ACTION_IMAGE_CAPTURE).apply {
                if (photoUri != null) {
                  putExtra(MediaStore.EXTRA_OUTPUT, photoUri)
                  addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
                }
              }

              if (photoUri != null && cameraIntent.resolveActivity(packageManager) != null) {
                pendingCameraPhotoUri = photoUri
                fileChooserLauncher.launch(cameraIntent)
              } else {
                fileChooserLauncher.launch(intent)
              }
            } else {
              fileChooserLauncher.launch(intent)
            }
          }
        )
      }
    }
  }
}

@SuppressLint("SetJavaScriptEnabled")
@Composable
fun MainScreen(
  activity: Activity,
  onOpenFileChooser: (Intent, Boolean, ValueCallback<Array<Uri>>) -> Unit
) {
  val context = LocalContext.current
  var webViewRef by remember { mutableStateOf<WebView?>(null) }
  var canGoBack by remember { mutableStateOf(false) }

  // Solicitar permisos en tiempo de ejecución (Ubicación de alta precisión y Cámara)
  val permissionsLauncher = rememberLauncherForActivityResult(
    ActivityResultContracts.RequestMultiplePermissions()
  ) { permissions ->
    // Permisos concedidos
  }

  LaunchedEffect(Unit) {
    val neededPermissions = mutableListOf<String>()
    if (ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_FINE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
      neededPermissions.add(Manifest.permission.ACCESS_FINE_LOCATION)
    }
    if (ContextCompat.checkSelfPermission(context, Manifest.permission.ACCESS_COARSE_LOCATION) != PackageManager.PERMISSION_GRANTED) {
      neededPermissions.add(Manifest.permission.ACCESS_COARSE_LOCATION)
    }
    if (ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
      neededPermissions.add(Manifest.permission.CAMERA)
    }
    if (neededPermissions.isNotEmpty()) {
      permissionsLauncher.launch(neededPermissions.toTypedArray())
    }
  }

  // Manejar el botón "Atrás" de Android dentro del historial del WebView
  BackHandler(enabled = canGoBack) {
    webViewRef?.goBack()
  }

  Scaffold(modifier = Modifier.fillMaxSize()) { innerPadding ->
    Box(
      modifier = Modifier
        .fillMaxSize()
        .padding(innerPadding)
        .imePadding()
    ) {
      AndroidView(
        factory = { ctx ->
          WebView(ctx).apply {
            layoutParams = ViewGroup.LayoutParams(
              ViewGroup.LayoutParams.MATCH_PARENT,
              ViewGroup.LayoutParams.MATCH_PARENT
            )

            settings.apply {
              javaScriptEnabled = true
              domStorageEnabled = true
              databaseEnabled = true
              allowFileAccess = true
              allowContentAccess = true
              setGeolocationEnabled(true)
              @Suppress("DEPRECATION")
              setGeolocationDatabasePath(ctx.filesDir.path)
              cacheMode = WebSettings.LOAD_DEFAULT
              useWideViewPort = true
              loadWithOverviewMode = true
              mediaPlaybackRequiresUserGesture = false
            }

            // Registrar puente JavaScript nativo para descargas y generación de PDF
            addJavascriptInterface(AndroidBridge(activity, this), "AndroidBridge")

            webViewClient = object : WebViewClient() {
              override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                canGoBack = view?.canGoBack() == true
              }
            }

            webChromeClient = object : WebChromeClient() {
              override fun onGeolocationPermissionsShowPrompt(
                origin: String?,
                callback: GeolocationPermissions.Callback?
              ) {
                // Otorgar permiso de geolocalización satelital para el trazado de polígonos
                callback?.invoke(origin ?: "file://", true, true)
              }

              override fun onPermissionRequest(request: PermissionRequest?) {
                if (request == null) return
                val hasCameraPerm = ContextCompat.checkSelfPermission(
                  activity,
                  Manifest.permission.CAMERA
                ) == PackageManager.PERMISSION_GRANTED
                if (hasCameraPerm) {
                  request.grant(request.resources)
                } else {
                  request.deny()
                }
              }

              override fun onShowFileChooser(
                webView: WebView?,
                filePathCallback: ValueCallback<Array<Uri>>?,
                fileChooserParams: FileChooserParams?
              ): Boolean {
                if (filePathCallback == null) return false
                val isCapture = fileChooserParams?.isCaptureEnabled == true
                val intent = fileChooserParams?.createIntent() ?: Intent(Intent.ACTION_GET_CONTENT).apply {
                  type = "image/*"
                }
                onOpenFileChooser(intent, isCapture, filePathCallback)
                return true
              }
            }

            // Cargar suite completa de Inspecciones ARQ 3D
            loadUrl("file:///android_asset/web/index.html")
            webViewRef = this
          }
        },
        update = { webView ->
          webViewRef = webView
        },
        modifier = Modifier.fillMaxSize()
      )
    }
  }
}
