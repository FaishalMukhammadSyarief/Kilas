import { useRef, useState } from 'react'
import { CircleAlert, FileCheck2, FileUp, LoaderCircle, X } from 'lucide-react'
import { Button, IconButton } from './Controls'
import styles from './Dropzone.module.css'

export type FileState = 'Idle' | 'Drag over' | 'Selected' | 'Invalid' | 'Loading'
type Props = {
  state: FileState
  filename?: string
  accept: string
  onFiles: (files: FileList) => void
  onClear: () => void
}

export function Dropzone({ state, filename, accept, onFiles, onClear }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const loading = state === 'Loading'
  const active = !loading && (over || state === 'Drag over')
  const invalid = state === 'Invalid'
  const message = active ? 'Release to select' : loading ? 'Preparing file…' : 'Drop a file here'
  return (
    <div className={styles.wrap}>
      <div className={styles.zone} data-active={active}
        onDragOver={event => {
          event.preventDefault()
          event.dataTransfer.dropEffect = loading ? 'none' : 'copy'
          setOver(true)
        }}
        onDragLeave={event => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false)
        }}
        onDrop={event => {
          event.preventDefault()
          setOver(false)
          if (!loading) onFiles(event.dataTransfer.files)
        }}>
        <input type="file" hidden ref={input} accept={accept} disabled={loading} onChange={event => {
          if (event.target.files?.length) onFiles(event.target.files)
          event.target.value = ''
        }} />
        <div className={styles.tile}>
          {loading ? <LoaderCircle className={styles.spin} aria-hidden /> : <FileUp aria-hidden />}
        </div>
        <strong role="status">{message}</strong>
        <small>{accept.replaceAll('.', '').toUpperCase().split(',').join(' · ')}</small>
        <Button variant="secondary" disabled={loading} onClick={() => input.current?.click()}>Browse files</Button>
      </div>
      {filename && (
        <div className={styles.file} data-invalid={invalid} role={invalid ? 'alert' : 'status'}>
          {invalid ? <CircleAlert size={19} /> : <FileCheck2 size={19} />}
          <div>{filename}<small>{invalid ? 'Choose one supported file.' : loading ? 'Loading preview…' : 'Ready to import'}</small></div>
          <IconButton icon={X} label="Clear file" onClick={onClear} />
        </div>
      )}
    </div>
  )
}
