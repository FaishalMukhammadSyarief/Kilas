import { render } from 'katex'
import 'katex/dist/katex.min.css'

export function renderFormula(element: HTMLElement, text: string, display: boolean) {
  try {
    render(text, element, { displayMode: display, trust: false, maxSize: 20, maxExpand: 500, strict: 'ignore' })
    element.removeAttribute('title')
    return true
  } catch {
    element.textContent = text
    element.title = 'Check the LaTeX syntax'
    return false
  }
}
