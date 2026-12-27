package expo.modules.mpvplayer.nativeplayer.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ClosedCaption
import androidx.compose.material.icons.filled.FormatListBulleted
import androidx.compose.material.icons.filled.SkipNext
import androidx.compose.material.icons.filled.Speed
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import expo.modules.mpvplayer.nativeplayer.PlayerViewModel

/**
 * JuanFlix: the row under the timeline, the way streaming apps lay it out:
 * a few labelled actions (speed, episodes, audio and subtitles, next episode)
 * instead of a top bar full of bare icons.
 */
@Composable
fun PlayerActionRow(viewModel: PlayerViewModel, modifier: Modifier = Modifier) {
    Row(
        modifier = modifier.fillMaxWidth().padding(top = 4.dp),
        horizontalArrangement = Arrangement.SpaceEvenly,
        verticalAlignment = Alignment.CenterVertically
    ) {
        if (viewModel.canChangeSpeed && viewModel.capabilities.speed) {
            SpeedMenu(viewModel) { open ->
                ActionButton(Icons.Default.Speed, speedButtonLabel(viewModel), open)
            }
        }
        if (viewModel.episodeList.isNotEmpty() && !viewModel.syncPlayActive) {
            ActionButton(Icons.Default.FormatListBulleted, viewModel.str("episodes", "Episodes")) {
                viewModel.showEpisodeList = true
                viewModel.scheduleAutoHide()
            }
        }
        if (viewModel.audioMenu.isNotEmpty() || viewModel.subtitleMenu.isNotEmpty()) {
            ActionButton(Icons.Default.ClosedCaption, viewModel.str("audioAndSubtitles", "Audio & Subtitles")) {
                viewModel.menuInteractionStarted()
                viewModel.showTrackPanel = true
            }
        }
        val hasNext = if (viewModel.syncPlayActive) viewModel.syncPlay?.hasNext == true else viewModel.nextEpisode != null
        if (hasNext) {
            ActionButton(Icons.Default.SkipNext, viewModel.str("nextEpisode", "Next episode")) {
                viewModel.playNextEpisode()
            }
        }
    }
}

private fun speedButtonLabel(viewModel: PlayerViewModel): String {
    val base = viewModel.str("speed", "Speed")
    return if (kotlin.math.abs(viewModel.speed - 1.0) < 0.01) base else "$base (${speedLabel(viewModel.speed)})"
}

@Composable
private fun ActionButton(icon: ImageVector, label: String, onClick: () -> Unit) {
    Row(
        modifier = Modifier
            .clip(RoundedCornerShape(8.dp))
            .clickable(role = Role.Button, onClick = onClick)
            .heightIn(min = 48.dp)
            .padding(horizontal = 10.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(icon, contentDescription = null, tint = Color.White, modifier = Modifier.size(22.dp))
        Spacer(modifier = Modifier.width(8.dp))
        Text(
            text = label,
            color = Color.White,
            fontSize = 14.sp,
            fontWeight = FontWeight.SemiBold,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}
