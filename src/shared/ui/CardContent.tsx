import { memo, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Dialog } from './Overlays'
import { useLiveQuery } from 'dexie-react-hooks'
import Markdown from 'react-markdown'
import remarkMath from 'remark-math'
import type { Root, Element, ElementContent } from 'hast'
import { renderFormula } from './formula'
import { db } from '../../data/database'
import { imageKey, safeImage, type Images } from '../../data/media'
import styles from './CardContent.module.css'

type Props = {
  text: string
  markdown?: boolean
  cardId?: string
  images?: Images
}

function Formula({ text, display }: { text: string; display: boolean }) {
  const host = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const element = host.current!
    renderFormula(element, text, display)
  }, [text, display])
  return <span ref={host} className={display ? styles.equation : styles.inline}/>
}

// Extract real image nodes after Markdown parsing. A code sample containing
// image syntax must remain text, and old cards may put images after the prompt.
function arrangeImages() {
  return (root: Root) => {
    const pictures: Element[] = []
    function retain(node: ElementContent): boolean {
      if (node.type === 'text') return !!node.value.trim()
      if (node.type !== 'element') return true
      if (node.tagName === 'img') {
        pictures.push(node)
        return false
      }
      const before = pictures.length
      node.children = node.children.filter(child => child.type === 'text' || retain(child))
      if (before === pictures.length) return true
      for (const child of [node.children[0], node.children.at(-1)]) {
        if (child?.type === 'text') child.value = child.value.trim()
      }
      return node.children.some(child => child.type !== 'text' || child.value)
    }
    const body = root.children.filter((node): node is ElementContent => node.type !== 'doctype' && retain(node))
    if (!pictures.length) return
    const column = (className: string, children: ElementContent[]): Element =>
      ({ type: 'element', tagName: 'div', properties: { className: [className] }, children })
    root.children = [column(styles.pictures, pictures)]
    if (body.length) root.children.push(column(styles.words, body))
  }
}

function StoredImage({ cardId, name, alt }: { cardId: string; name: string; alt: string }) {
  const [expanded, setExpanded] = useState(false)
  const image = useLiveQuery(async () => (await db.media.get(cardId))?.images[name] ?? null, [cardId, name])
  if (image === undefined) return null
  if (!safeImage(image)) return <span className={styles.missing}>Image unavailable · {alt}</span>
  return <>
    <button className={styles.zoom} type="button" aria-label={'Enlarge image ' + alt}
      aria-haspopup="dialog" onClick={() => setExpanded(true)}>
      <img src={image} alt={alt}/>
    </button>
    {expanded && createPortal(
      <Dialog title={alt || 'Image'} wide onClose={() => setExpanded(false)}>
        <img className={styles.expanded} src={image} alt={alt}/>
      </Dialog>, document.body)}
  </>
}

// Markdown is mapped to React nodes. Raw HTML stays text and image URLs never reach the network.
export const CardContent = memo(function CardContent({ text, markdown, images, cardId }: Props) {
  if (!markdown) return <div className={styles.plain}>{text}</div>
  return (
    <div className={styles.content}>
      <Markdown remarkPlugins={[remarkMath]} rehypePlugins={[arrangeImages]} components={{
        a: ({ href, children }) => href && /^https?:\/\//i.test(href)
          ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a> : <>{children}</>,
        img: ({ src, alt = '' }) => {
          if (typeof src === 'string' && imageKey.test(src)) {
            if (cardId) return <StoredImage cardId={cardId} name={src} alt={alt}/>
            const image = images?.[src]
            if (safeImage(image)) return <img src={image} alt={alt}/>
          }
          return <span className={styles.missing}>Image unavailable{alt && ' · ' + alt}</span>
        },
        code: ({ className, children }) => className?.includes('math-inline') || className?.includes('math-display')
          ? <Formula text={String(children)} display={className.includes('math-display')}/>
          : <code>{children}</code>,
      }}>{text}</Markdown>
    </div>
  )
})
