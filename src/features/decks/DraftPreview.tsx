import type { Pair } from '../../data/records'
import { FlashcardSurface, type FlipDirection } from '../../shared/ui/Study'
import { PaperPrint } from './SideArt'
import { useCardStack } from '../study/useCardStack'
import { artwork, formatCardNumber, type Deck } from './decks'
import { adjacentIndex } from './drafts'
import styles from './CardEditor.module.css'

export type Paging = { action: 'next' | 'previous'; pull: number }

export function DraftPreview({ deck, pairs, index, motion, step, direction, number }: {
  deck: Deck
  pairs: Pair[]
  index: number
  motion: Paging
  step: (delta: number, pull: number) => void
  direction: FlipDirection
  number?: number
}) {
  const label = (i: number) => formatCardNumber(number ?? i + 1)
  const { stack } = useCardStack({ index, pair: pairs[index] }, String(index), () => motion, ({ index: i, pair }, leaving) => {
    return <FlashcardSurface preview leaving={leaving} depth={Math.min(3, pairs.length)}
      number={label(i)} direction={direction} deck={deck.name} icon={artwork[deck.art].icon}
      art={{ question: <PaperPrint answer={false}/>, answer: <PaperPrint answer/> }}
      onSwipe={pairs.length > 1 ? step : undefined}
      adjacent={delta => {
        const target = adjacentIndex(i, delta, pairs.length)
        const next = pairs[target]
        return { number: label(target), text: next.front || 'Your question', markdown: next.markdown, images: next.images }
      }}
      markdown={pair.markdown} images={pair.images}
      front={pair.front || 'Your question'} back={pair.back || 'Your answer'}/>
  })
  return <div className={styles.preview} role="region" aria-label="Card preview">{stack}</div>
}
