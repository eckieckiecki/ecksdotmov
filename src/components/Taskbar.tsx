import { useRef, useState, useEffect, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { ThemeProvider } from 'styled-components'
import './Taskbar.css'
import { AppBar, Toolbar, Button, MenuList, MenuListItem, Frame, Handle } from 'react95'
import original from 'react95/dist/themes/vistaesqueMidnight'
import logoIMG from '../assets/redfloppy.png'
import powerIMG from '../assets/power.png'
import images from '../assets/images.js'
import { getWindowsSnapshot, subscribeToWindows } from './winbox/windowRegistry'
import type WinBox from './winbox/winbox.min.jsx'

interface TaskbarProps {
  isMobile: boolean
  darkMode: boolean 
  crtEnabled: boolean
  toggleDarkMode: () => void
  toggleCRT: () => void
  openVideoWindow: () => void
  openGalleryWindow: () => void
  openAboutMeWindow: () => void
  openContactWindow: () => void
  openDonateWindow: () => void
  openCreditsWindow: () => void
  showWelcome: boolean
  setShowWelcome: (val: boolean) => void
}

const Taskbar = ({
  isMobile, darkMode, crtEnabled,
  toggleDarkMode, toggleCRT,
  openVideoWindow, openGalleryWindow, openAboutMeWindow, openCreditsWindow,
  showWelcome, setShowWelcome,
}: TaskbarProps) => {
  const [open, TaskbarOpen] = useState(false)
  const openWindows = useSyncExternalStore(subscribeToWindows, getWindowsSnapshot)
  const startBtnRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const [menuPos, setMenuPos] = useState({ bottom: 0, left: 0 })
  const [menuReady, setMenuReady] = useState(false);

useEffect(() => {
  if (open) {
    const timer = setTimeout(() => setMenuReady(true), 200);
    return () => clearTimeout(timer);
  } else {
    setMenuReady(false);
  }
}, [open]);

  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
  const dateString = now.toLocaleDateString([], { month: '2-digit', day: '2-digit', year: 'numeric' })

  const handleWindowClick = (winbox: WinBox) => {
    if (winbox.window.classList.contains('winbox-closing')) return
    if (winbox.min) {
      winbox.restore()
      winbox.focus()
    } else if (winbox.focused) {
      winbox.minimize()
    } else {
      winbox.focus()
    }
  }

  const handleStartClick = () => {
    if (startBtnRef.current) {
      const rect = startBtnRef.current.getBoundingClientRect()
      setMenuPos({
        bottom: window.innerHeight - rect.top, 
        left: rect.left,
      })
    }
    TaskbarOpen(prev => !prev)
  }

  useEffect(() => {
    if (!open) return
    function handleClickOutside(event: MouseEvent) {
      if (
        menuRef.current && !menuRef.current.contains(event.target as Node) &&
        startBtnRef.current && !startBtnRef.current.contains(event.target as Node)
      ) { TaskbarOpen(false) }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  return (
    <div className="taskbar">
      <ThemeProvider theme={original}>
        <AppBar
          fixed={true}
          style={{
            top: 'auto', bottom: 0, position: 'fixed', zIndex: 20,
            height: isMobile ? '2.375rem' : undefined,
            minHeight: isMobile ? '2.375rem' : undefined,
          }}
        >
          <Toolbar
            noPadding
            style={{
              justifyContent: 'space-between',
              minHeight: isMobile ? '2.375rem' : undefined,
              padding: isMobile ? '0 2px' : undefined,
            }}
          >
            <div className="taskbar-main">
              <Button
                ref={startBtnRef}
                onClick={handleStartClick}
                active={open ? true : false}
                style={{
                  fontWeight: 'bold',
                  marginRight: isMobile ? 2 : 4, marginLeft: isMobile ? 2 : 6,
                  fontFamily: 'Pixeloid Sans Bold',
                  fontSize: isMobile ? '0.85em' : '0.70em',
                  height: isMobile ? '1.75rem' : '2.25rem',
                  minWidth: isMobile ? '3.75rem' : '4.5rem',
                  padding: isMobile ? '0.13rem 0.4rem' : '0.19rem 0.5rem',
                }}
              >
                <img src={logoIMG} alt='START' style={{ height: isMobile ? '0.9rem' : '1.3rem', marginRight: isMobile ? 4 : 5 }} />
                START
              </Button>
              <Handle size={isMobile ? '1.625rem' : '2.25rem'} style={{ marginRight: isMobile ? 4 : 6, marginLeft: isMobile ? 2 : 2 }} />

              <div className="taskbar-shortcuts">
              {[
                { src: images.youtube, alt: 'YouTube', tooltip: 'YOUTUBE', url: 'https://youtube.com/ecksposting' },
                { src: images.instagram, alt: 'Instagram', tooltip: 'INSTAGRAM', url: 'https://instagram.com/ecksposting' },
                { src: images.xitter, alt: 'Xitter', tooltip: 'XITTER', url: 'https://twitter.com/ecksposting' },
                { src: images.newgrounds, alt: 'Newgrounds', tooltip: 'NEWGROUNDS', url: 'https://eckslol.newgrounds.com/' },
                { src: images.tiktok, alt: 'TikTok', tooltip: 'TIKTOK', url: 'https://tiktok.com/@ecks.wtf' },
              ].map((icon) => (
                <div
                  key={icon.alt}
                  style={{ position: 'relative', display: 'inline-block', marginRight: isMobile ? '0.3rem' : '0.7rem' }}
                  onClick={() => window.open(icon.url, '_blank', 'noopener,noreferrer')}
                >
                  <img src={icon.src} alt={icon.alt} className="taskbar-item" style={{ height: isMobile ? '1.25rem' : undefined, width: isMobile ? '1.25rem' : undefined }} />
                  <div className="taskbar-tooltip" style={{ fontSize: isMobile ? '0.625rem' : undefined }}>{icon.tooltip}</div>
                </div>
              ))}
              </div>

              <div className="taskbar-windows" aria-label="Open windows">
                {openWindows.map((item) => (
                  <Button
                    key={item.id}
                    active={item.focused && !item.minimized}
                    aria-pressed={item.focused && !item.minimized}
                    title={item.title}
                    className="taskbar-window-button"
                    onMouseDown={(event) => event.stopPropagation()}
                    onClick={() => handleWindowClick(item.winbox)}
                  >
                    {item.icon && <img src={item.icon} alt="" className="taskbar-window-icon" />}
                    <span className="taskbar-window-title">{item.title}</span>
                  </Button>
                ))}
              </div>
              </div>
            
            <div style={{ position: 'relative', display: 'inline-block' }} onClick={toggleDarkMode}>
              <img className="taskbar-corner-item" src={darkMode ? images.darkmode : images.lightmode} alt={darkMode ? "DARK MODE" : "LIGHT MODE"} style={{ height: isMobile ? 22 : 33, width: isMobile ? 22 : 33, marginRight: isMobile ? 4 : 4 }} />
              <div className="taskbar-tooltip" style={{ left: '50%', transform: 'translateX(-50%)', pointerEvents: 'none' }}>{darkMode ? "Theme: After Dark" : "Theme: Rise N' Grind"}</div>
            </div>
            <div style={{ position: 'relative', display: 'inline-block' }} onClick={toggleCRT}>
              <img className="taskbar-corner-item" src={crtEnabled ? images.crtmode : images.lcdmode} alt={crtEnabled ? "CRT" : "LCD"} style={{ height: isMobile ? 22 : 33, width: isMobile ? 22 : 33, marginRight: isMobile ? 4 : 11 }} />
              <div className="taskbar-tooltip" style={{ left: '33%', transform: 'translateX(-50%)', pointerEvents: 'none' }}>{crtEnabled ? "Display: CRT" : "Display: LCD"}</div>
            </div>

            <Frame
              variant='well'
              style={{
                right: 'auto',
                padding: isMobile ? '0.05rem' : '0.1rem',
                width: isMobile ? '90px' : '140px',
                height: isMobile ? '28px' : '40px',
                textAlign: 'center',
                fontSize: isMobile ? '0.8rem' : '1rem',
                fontWeight: 'bold',
                color: '#fff',
                backgroundColor: '#000',
                border: 'black inset 2px',
                borderRadius: '0.1rem',
                marginTop: isMobile ? 2 : 4,
                marginBottom: isMobile ? 2 : 4,
                marginRight: isMobile ? 2 : 6,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                flexShrink: 0,
              }}
            >
              <div style={{ lineHeight: isMobile ? 1 : 0.6 }}>
                <div style={{ fontFamily: 'Pixeloid Sans Bold', fontSize: isMobile ? '0.55em' : '0.8em' }}>{timeString}</div>
                <div style={{ fontFamily: 'Pixeloid Sans', fontSize: isMobile ? '0.55em' : '0.8em', marginTop: isMobile ? 2 : 6 }}>{dateString}</div>
              </div>
            </Frame>
          </Toolbar>
        </AppBar>
      </ThemeProvider>

      {createPortal(
  <div
      className={`start-menu${open ? ' open' : ''}${menuReady ? ' ready' : ''}`}
    ref={menuRef}
    style={{
      position: 'fixed',
      bottom: `calc(${menuPos.bottom}px + 8px)`,
      left: `0px`,
      zIndex: 21,
      display: 'flex',
      alignItems: 'stretch',
      overflow: 'hidden',
      backgroundColor: 'rgb(32, 32, 32)',
    }}
    onClick={() => TaskbarOpen(false)}
  >
          <div
  style={{
    width: '22px',
    position: 'relative',
    flexShrink: 0,
    background: 'linear-gradient(180deg,rgba(255, 0, 0, 1) 77%, rgba(163, 0, 0, 1) 100%)',
    pointerEvents: 'none',
    borderStyle: 'solid',
    borderWidth: '2px',
    borderLeftColor: 'rgb(128, 128, 128)',
    borderTopColor: 'rgb(128, 128, 128)',
    borderRightColor: 'rgb(0, 0, 0)',
    borderBottomColor: 'rgb(0, 0, 0)',
    borderRight: 0,
  }}>
  <span
    style={{
      position: 'absolute',
      left: '50%',
      top: '82%',
      transform: 'translate(-50%, -50%) rotate(-90deg)',
      color: 'white',
      whiteSpace: 'nowrap',
      fontFamily: 'Pixeloid Sans Bold',
    }}
  >
    3CKS.NET
  </span>
</div>

          
          <MenuList style={{ margin: 0, borderWidth: '0px' }}>
            <MenuListItem className="taskbar-tab" onClick={openVideoWindow} style={{ cursor: 'pointer' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                <img src={images.desktop_videos} loading="eager" alt="VIDEOS" style={{ width: '1.25rem', height: '1.25rem', filter: 'drop-shadow(1px 1px 2px #000)' }} />
                <span className="startmenu-text">VIDEOS</span>
              </span>
            </MenuListItem>
            <MenuListItem className="taskbar-tab" onClick={openGalleryWindow} style={{ cursor: 'pointer' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                <img src={images.desktop_gallery} loading="eager" alt="GALLERY" style={{ width: '1.25rem', height: '1.25rem', filter: 'drop-shadow(1px 1px 2px #000)' }} />
                <span className="startmenu-text">GALLERY</span>
              </span>
            </MenuListItem>
            <MenuListItem className="taskbar-tab" onClick={openAboutMeWindow} style={{ cursor: 'pointer' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                <img src={images.desktop_about} loading="eager" alt="ABOUT" style={{ width: '1.25rem', height: '1.25rem', filter: 'drop-shadow(1px 1px 2px #000)' }} />
                <span className="startmenu-text">ABOUT</span>
              </span>
            </MenuListItem>
            <MenuListItem className="taskbar-tab" onClick={showWelcome ? () => {} : () => setShowWelcome(true)} style={{ cursor: 'pointer' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                <img src={images.blog} loading="eager" alt="BLOG" style={{ width: '1.25rem', height: '1.25rem', filter: 'drop-shadow(1px 1px 2px #000)' }} />
                <span className="startmenu-text">BLOG</span>
              </span>
            </MenuListItem>
            <div style={{ height: '1px', backgroundColor: '#ffffff', margin: '2px 0' }} />
            <MenuListItem className="taskbar-tab" onClick={() => window.open('https://tornada.net/', '_blank', 'noopener,noreferrer')} style={{ cursor: 'pointer' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                <img src={images.tornada} loading="eager" alt="tornada.net" style={{ width: '1.25rem', height: '1.25rem', filter: 'drop-shadow(1px 1px 2px #000)' }} />
                <span className="startmenu-text">tornada.net</span>
              </span>
            </MenuListItem>
            <div style={{ height: '1px', backgroundColor: '#ffffff', margin: '2px 0' }} />
            <MenuListItem className="taskbar-tab" onClick={openCreditsWindow} style={{ cursor: 'pointer' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                <img src={images.notepad} loading="eager" alt="CREDITS" style={{ width: '1.25rem', height: '1.25rem', filter: 'drop-shadow(1px 1px 2px #000)' }} />
                <span className="startmenu-text">Credits</span>
              </span>
            </MenuListItem>
            <MenuListItem disabled style={{ cursor: 'not-allowed', backgroundColor: 'rgb(15, 15, 15)', filter: 'grayscale(100%) brightness(80%)', opacity: 0.66 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
                <img src={powerIMG} loading="eager" alt="SHUTDOWN" style={{ width: '1.25rem', height: '1.25rem', filter: 'drop-shadow(1px 1px 2px #000)' }} />
                <span className="startmenu-text">Shut Down</span>
              </span>
            </MenuListItem>
          </MenuList>
        </div>,
        document.body
      )}
    </div>
  )
}

export default Taskbar