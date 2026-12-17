import { useState } from 'react'
import { Dropdown, Textarea } from '../../shared/ui/Controls'
import { Dropzone, type FileState } from '../../shared/ui/Dropzone'
import { Card, Stack } from '../../shared/ui/Layout'
import styles from './Previews.module.css'

export function TextareaLab() {
  const [description, setDescription] = useState('From simple circuits to the behavior of capacitors and inductors.')
  const [question, setQuestion] = useState('What happens to current when resistance doubles at a fixed voltage?')
  return (
    <Card>
      <div className={styles.heading}><h2>Textarea</h2></div>
      <Stack>
        <Textarea label="Deck description" value={description} maxLength={240}
          onChange={event => setDescription(event.target.value)} hint={'Optional · ' + description.length + ' / 240'} />
        <Textarea label="Flashcard question" required value={question} placeholder="Write a question…"
          onChange={event => setQuestion(event.target.value)} error={question.trim() ? undefined : 'Enter a question.'} />
      </Stack>
    </Card>
  )
}

const files: Record<FileState, string | undefined> = {
  Idle: undefined, 'Drag over': undefined, Selected: 'circuits.csv', Invalid: 'circuits.pdf', Loading: 'circuits.csv',
}

export function DropzoneLab() {
  const [state, setState] = useState<FileState>('Idle')
  const [filename, setFilename] = useState<string>()
  const accept = '.csv,.tsv,.json'
  function preview(next: FileState) {
    setState(next)
    setFilename(files[next])
  }
  return (
    <Card>
      <div className={styles.heading}>
        <h2>File dropzone</h2>
        <Dropdown aria-label="File state" value={state} onChange={event => preview(event.target.value as FileState)}>
          {Object.keys(files).map(name => <option key={name}>{name}</option>)}
        </Dropdown>
      </div>
      <Dropzone state={state} filename={filename} accept={accept} onClear={() => preview('Idle')}
        onFiles={list => {
          if (!list.length) return
          const name = list[0].name
          setFilename(list.length === 1 ? name : list.length + ' files')
          setState(list.length === 1 && accept.split(',').some(ext => name.toLowerCase().endsWith(ext)) ? 'Selected' : 'Invalid')
        }} />
    </Card>
  )
}
