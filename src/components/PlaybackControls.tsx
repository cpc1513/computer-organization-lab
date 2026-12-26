import { Pause, Play, RotateCcw, StepForward } from 'lucide-react'

export function PlaybackControls({ playing, onToggle, onStep, onReset, speed, onSpeedChange }: {
  playing: boolean
  onToggle: () => void
  onStep: () => void
  onReset: () => void
  speed: number
  onSpeedChange: (speed: number) => void
}) {
  return (
    <div className="playback" aria-label="动画播放控制">
      <button className="control-button primary-control" onClick={onToggle}>{playing ? <Pause size={16} /> : <Play size={16} />}{playing ? '暂停' : '播放'}</button>
      <button className="control-button" onClick={onStep}><StepForward size={16} />单步</button>
      <button className="control-button" onClick={onReset}><RotateCcw size={16} />重置</button>
      <label className="speed-control">速度
        <select value={speed} onChange={(event) => onSpeedChange(Number(event.target.value))}>
          <option value={0.5}>0.5×</option><option value={1}>1×</option><option value={2}>2×</option>
        </select>
      </label>
    </div>
  )
}
