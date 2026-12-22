import { IS_APPLE_DEVICE } from '@/constant'

export const loadFonts = () => {
  // Apple WebKit can carry a COLR flag's last paint color into adjacent text.
  // Select the bitmap face before mounting, including iPads in desktop mode.
  if (IS_APPLE_DEVICE && (navigator.vendor?.startsWith('Apple') || navigator.maxTouchPoints > 0)) {
    document.documentElement.style.setProperty('--twemoji-family', 'TwemojiBitmap')
  }

  if (__FONT__ === 'cdn') {
    const createLink = (href: string) => {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = href
      link.media = 'print'
      link.onload = () => {
        link.media = 'all'
      }
      document.head.appendChild(link)
    }

    createLink('https://unpkg.com/subsetted-fonts@latest/MiSans-VF/MiSans-VF.css')
    createLink('https://unpkg.com/subsetted-fonts@latest/SarasaUiSC-Regular/SarasaUiSC-Regular.css')
    createLink('https://unpkg.com/subsetted-fonts@latest/PingFangSC-Regular/PingFangSC-Regular.css')
    createLink('https://unpkg.com/@fontsource/fira-sans')
  } else if (__FONT__ === 'misans') {
    import('subsetted-fonts/MiSans-VF/MiSans-VF.css')
  } else if (__FONT__ === 'sarasa') {
    import('subsetted-fonts/SarasaUiSC-Regular/SarasaUiSC-Regular.css')
  } else if (__FONT__ === 'pingfang') {
    import('subsetted-fonts/PingFangSC-Regular/PingFangSC-Regular.css')
  } else if (__FONT__ === 'firasans') {
    import('@fontsource/fira-sans/index.css')
  } else if (__FONT__ === 'none') {
  } else {
    import('@fontsource/fira-sans/index.css')
    import('subsetted-fonts/MiSans-VF/MiSans-VF.css')
    import('subsetted-fonts/SarasaUiSC-Regular/SarasaUiSC-Regular.css')
    import('subsetted-fonts/PingFangSC-Regular/PingFangSC-Regular.css')
  }
}
