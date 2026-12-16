import type { ComponentProps } from 'react'
import styles from './Layout.module.css'

type LayoutProps = ComponentProps<'div'>

export function Stack({ className = '', ...props }: LayoutProps) {
  return <div className={`${styles.stack} ${className}`} {...props} />
}

export function Cluster({ className = '', ...props }: LayoutProps) {
  return <div className={`${styles.cluster} ${className}`} {...props} />
}

export function Grid(props: LayoutProps) {
  return <div className={styles.grid} {...props} />
}

export function Card({ className = '', ...props }: ComponentProps<'section'>) {
  return <section className={`${styles.card} ${className}`} {...props} />
}
