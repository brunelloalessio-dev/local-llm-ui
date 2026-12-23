// The menus of the app: the one at the top and the one in the notification area.
import { Menu, type MenuItemConstructorOptions } from 'electron'
import type { Command } from '../shared/types'
import { computerTexts } from './language'

/** What the menu asks the app to do. */
export type MenuActions = {
  checkUpdates: () => void
  send: (name: Command) => void
  /** For what acts on the chat in sight: with the window closed it does nothing. */
  act: (name: Command) => void
  lockNow: () => void
}

/**
 * Builds and sets the application menu in the current language.
 *
 * @param actions what the entries of Fioca's own do
 */
export function setAppMenu({ checkUpdates, send, act, lockNow }: MenuActions): void {
  const texts = computerTexts().computer.menu
  const onMac = process.platform === 'darwin'
  const updates: MenuItemConstructorOptions = { label: texts.updates, click: checkUpdates }
  const quit: MenuItemConstructorOptions = { role: 'quit', label: texts.quit }
  const separator: MenuItemConstructorOptions = { type: 'separator' }
  const template: MenuItemConstructorOptions[] = [
    {
      label: 'Fioca',
      submenu: onMac
        ? [
            { role: 'about', label: texts.about },
            updates,
            separator,
            { role: 'hide', label: texts.hide },
            { role: 'hideOthers', label: texts.hideOthers },
            { role: 'unhide', label: texts.showAll },
            separator,
            quit
          ]
        : [updates, separator, quit]
    },
    {
      label: texts.edit,
      submenu: [
        { role: 'undo', label: texts.undo },
        { role: 'redo', label: texts.redo },
        separator,
        { role: 'cut', label: texts.cut },
        { role: 'copy', label: texts.copy },
        { role: 'paste', label: texts.paste },
        { role: 'selectAll', label: texts.selectAll }
      ]
    },
    {
      label: texts.view,
      submenu: [
        { role: 'zoomIn', label: texts.zoomIn },
        { role: 'zoomOut', label: texts.zoomOut },
        { role: 'resetZoom', label: texts.zoomReset },
        separator,
        { label: texts.sidebar, accelerator: 'CmdOrCtrl+B', click: () => act('sidebar') }
      ]
    },
    {
      label: texts.chat,
      submenu: [
        { label: texts.newChat, accelerator: 'CmdOrCtrl+N', click: () => send('new-chat') },
        separator,
        // ! No Ctrl+Alt with a letter: on Windows it is AltGr, which writes characters such as @ and €.
        { label: texts.retry, accelerator: 'CmdOrCtrl+Shift+R', click: () => act('retry') },
        { label: texts.copyLast, accelerator: 'CmdOrCtrl+Shift+C', click: () => act('copy-last') },
        { label: texts.web, accelerator: 'CmdOrCtrl+Shift+W', click: () => act('web') },
        separator,
        { label: texts.settings, accelerator: 'CmdOrCtrl+,', click: () => send('settings') },
        ...(onMac ? [{ label: texts.lock, accelerator: 'Alt+CmdOrCtrl+L', click: lockNow }] : [])
      ]
    },
    {
      label: texts.window,
      submenu: [
        { role: 'minimize', label: texts.minimize },
        ...(onMac ? [{ role: 'zoom' as const, label: texts.zoom }] : []),
        { role: 'close', label: texts.close }
      ]
    }
  ]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

/**
 * The menu of the icon in the notification area, outside the Mac.
 *
 * @param open brings the window to the front
 * @param quit turns Fioca off
 * @returns the menu and the line shown over the icon
 */
export function trayMenu(
  open: () => void,
  quit: () => void,
  extra: { ask: () => void; newChat: () => void; keys: string | null } | null = null
): { menu: Menu; tooltip: string } {
  const texts = computerTexts().computer.tray
  const menu = Menu.buildFromTemplate([
    ...(extra
      ? ([
          { label: texts.ask, accelerator: extra.keys ?? undefined, registerAccelerator: false, click: extra.ask },
          { label: texts.newChat, click: extra.newChat }
        ] as MenuItemConstructorOptions[])
      : []),
    { label: texts.open, click: open },
    { type: 'separator' },
    { label: texts.quit, click: quit }
  ])
  return { menu, tooltip: texts.running }
}
