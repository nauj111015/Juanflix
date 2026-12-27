package expo.modules.mpvplayer.nativeplayer.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import expo.modules.mpvplayer.nativeplayer.PlayerViewModel
import expo.modules.mpvplayer.nativeplayer.TrackMenuItemRecord

/**
 * JuanFlix: audio and subtitles in one screen, two columns side by side, the
 * way streaming apps show them. A pick applies at once and the panel stays, so
 * both can be changed in one visit; the X or a tap outside closes it. The
 * finer tools (sync, boost, size, search) sit under each column in the old
 * menus, for whoever is allowed them.
 */
@Composable
fun TrackPanel(viewModel: PlayerViewModel) {
    val close = {
        viewModel.showTrackPanel = false
        viewModel.scheduleAutoHide()
    }
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xE6000000))
            .pointerInput(Unit) { detectTapGestures { close() } }
            .windowInsetsPadding(WindowInsets.safeDrawing)
            .padding(horizontal = 24.dp, vertical = 16.dp)
    ) {
        Row(
            modifier = Modifier
                .fillMaxSize()
                .padding(top = 8.dp, end = 48.dp),
            horizontalArrangement = Arrangement.spacedBy(32.dp)
        ) {
            if (viewModel.audioMenu.isNotEmpty()) {
                TrackColumn(
                    title = viewModel.str("audio", "Audio"),
                    items = viewModel.audioMenu,
                    onPick = viewModel::selectAudio,
                    modifier = Modifier.weight(1f),
                ) {
                    if (viewModel.isMpvEngine && viewModel.capabilities.decoderSettings && !viewModel.subtitleSyncHidden) {
                        AudioMenu(viewModel) { open -> MoreButton(viewModel.str("audioSync", "Audio Sync"), open) }
                    }
                }
            }
            if (viewModel.subtitleMenu.isNotEmpty()) {
                TrackColumn(
                    title = viewModel.str("subtitles", "Subtitles"),
                    items = viewModel.subtitleMenu,
                    onPick = viewModel::selectSubtitle,
                    modifier = Modifier.weight(1f),
                ) {
                    val hasMore = viewModel.uiOptions.subtitleSearchEnabled ||
                        (viewModel.capabilities.decoderSettings &&
                            (!viewModel.subtitleScaleLocked || !viewModel.subtitleSyncHidden))
                    if (hasMore) {
                        SubtitleMenu(viewModel) { open -> MoreButton(viewModel.str("subtitleSize", "Subtitle Size"), open) }
                    }
                }
            }
        }
        IconButton(
            onClick = close,
            modifier = Modifier.align(Alignment.TopEnd).size(48.dp)
        ) {
            Icon(
                imageVector = Icons.Default.Close,
                contentDescription = viewModel.str("close", "Close"),
                tint = Color.White,
                modifier = Modifier.size(30.dp)
            )
        }
    }
}

@Composable
private fun TrackColumn(
    title: String,
    items: List<TrackMenuItemRecord>,
    onPick: (TrackMenuItemRecord) -> Unit,
    modifier: Modifier,
    footer: @Composable () -> Unit,
) {
    Column(
        modifier = modifier
            .fillMaxHeight()
            // Taps inside a column never close the panel.
            .pointerInput(Unit) { detectTapGestures { } }
    ) {
        Text(
            text = title,
            color = Color.White,
            fontSize = 22.sp,
            fontWeight = FontWeight.Bold,
            modifier = Modifier.padding(bottom = 12.dp)
        )
        LazyColumn(modifier = Modifier.weight(1f, fill = false)) {
            items(items) { item ->
                TrackRow(item) { onPick(item) }
            }
        }
        footer()
    }
}

@Composable
private fun TrackRow(item: TrackMenuItemRecord, onClick: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(role = Role.RadioButton, onClick = onClick)
            .padding(vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Box(modifier = Modifier.width(32.dp)) {
            if (item.selected) {
                Icon(Icons.Default.Check, contentDescription = null, tint = Color.White, modifier = Modifier.size(22.dp))
            }
        }
        Text(
            text = item.label,
            color = if (item.selected) Color.White else Color(0xFFB3B3B3),
            fontSize = 17.sp,
            fontWeight = if (item.selected) FontWeight.SemiBold else FontWeight.Normal,
            maxLines = 2,
            overflow = TextOverflow.Ellipsis
        )
    }
}

@Composable
private fun MoreButton(label: String, onClick: () -> Unit) {
    Spacer(modifier = Modifier.size(4.dp))
    TextButton(onClick = onClick) {
        Text("$label…", color = Color(0xFFB3B3B3), fontSize = 14.sp)
    }
}
