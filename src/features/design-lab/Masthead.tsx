import styles from './DesignLab.module.css'

export function Masthead() {
  return (
    <header className={styles.masthead}>
      <div>
        <h1>Design Lab<span>.</span></h1>
        <p>Knowledge through Interactive Learning and Active Study</p>
      </div>
      <svg className={styles.art} viewBox="0 0 460 224" fill="none" aria-hidden>
        <defs>
          <pattern id="stripes" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(36)">
            <rect width="2" height="7" fill="var(--color-ivory)" />
          </pattern>
          <pattern id="dots" width="8" height="8" patternUnits="userSpaceOnUse">
            <circle cx="4" cy="4" r="1.1" fill="var(--color-ivory)" />
          </pattern>
          <path id="spark" d="M0 -20 Q1 -1 20 0 Q1 1 0 20 Q-1 1 -20 0 Q-1 -1 0 -20Z" />
        </defs>
        <circle cx="251" cy="97" r="88" fill="var(--color-mustard)" />
        <circle cx="395" cy="191" r="115" fill="url(#stripes)" />
        <path d="M101 224A125 125 0 0 1 226 99V224Z" fill="#91ac97" />
        <path d="M101 224A125 125 0 0 1 226 99V224Z" fill="url(#dots)" />
        <g stroke="var(--color-ivory)" strokeWidth="1.3">
          <ellipse cx="248" cy="110" rx="207" ry="51" transform="rotate(-22 248 110)" />
          <ellipse cx="248" cy="110" rx="204" ry="43" transform="rotate(-27 248 110)" />
        </g>
        <g transform="translate(257 183) rotate(8)" fill="var(--color-vermilion)">
          {Array.from({ length: 8 }, (_, i) => (
            <rect key={i} x="-10" y="-84" width="20" height="168" transform={`rotate(${i * 22.5})`} />
          ))}
        </g>
        <g fill="var(--color-ivory)">
          <use href="#spark" transform="translate(100 72) scale(1.2)" />
          <use href="#spark" transform="translate(130 43) scale(.48)" />
          <use href="#spark" transform="translate(372 85) scale(.7)" />
          <circle cx="159" cy="19" r="2" />
          <circle cx="63" cy="123" r="3" />
        </g>
        <circle cx="402" cy="24" r="8" fill="var(--color-vermilion)" />
      </svg>
    </header>
  )
}
