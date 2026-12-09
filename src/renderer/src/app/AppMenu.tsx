import { MenuDrawer } from '../components/sidebar/MenuDrawer'
import { Sidebar } from '../components/sidebar/Sidebar'
import {
  ChatListContext,
  FooterContext,
  RowCommandsContext,
  SidebarCommandsContext
} from '../components/sidebar/sidebarState'
import { bind, ContextStack } from './ContextStack'
import { useReadyFrame } from './appFrame'

/**
 * The sidebar, in the drawer on a narrow screen and beside the chat on a wide one.
 *
 * @returns the drawer
 */
export function AppMenu() {
  const frame = useReadyFrame()
  return (
    <MenuDrawer position={{ menu: frame.menu, drag: frame.drag }} onClose={() => frame.setMenu(false)}>
      <ContextStack
        bindings={[
          bind(ChatListContext, frame.slices.list),
          bind(RowCommandsContext, frame.sidebar.rows),
          bind(SidebarCommandsContext, frame.sidebar.commands),
          bind(FooterContext, frame.slices.footer)
        ]}
      >
        <Sidebar />
      </ContextStack>
    </MenuDrawer>
  )
}
