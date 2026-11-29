import type { Meta, StoryObj } from '@storybook/react-vite';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarProvider,
} from './sidebar';

/**
 * Foundation/Sidebar (launch 281). The rail's nav scrolls inside SidebarContent with the footer below it. At a 720px
 * viewport (set for this story in `.storybook/test-runner.ts`), more items than fit are cut at the footer, and the
 * content fades over 24px at the cut so the cut reads as "more below".
 */
const meta = {
    title: 'Foundation/Sidebar',
    component: Sidebar,
    parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Sidebar>;

export default meta;
type Story = StoryObj<typeof meta>;

const sections = ['Content', 'Commerce', 'People', 'Settings'];
const items = ['Overview', 'Records', 'Imports', 'Exports', 'Reports', 'Archive'];

export const RailCutAt720: Story = {
    render: () => (
        <SidebarProvider>
            <Sidebar collapsible="none" className="h-svh border-r">
                <SidebarHeader className="px-4 py-3 text-sm font-semibold">Workspace</SidebarHeader>
                <SidebarContent>
                    {sections.map((section) => (
                        <SidebarGroup key={section}>
                            <SidebarGroupLabel>{section}</SidebarGroupLabel>
                            <SidebarGroupContent>
                                <SidebarMenu>
                                    {items.map((item) => (
                                        <SidebarMenuItem key={item}>
                                            <SidebarMenuButton>{`${section} ${item.toLowerCase()}`}</SidebarMenuButton>
                                        </SidebarMenuItem>
                                    ))}
                                </SidebarMenu>
                            </SidebarGroupContent>
                        </SidebarGroup>
                    ))}
                </SidebarContent>
                <SidebarFooter className="border-t px-4 py-3 text-sm">Signed in</SidebarFooter>
            </Sidebar>
        </SidebarProvider>
    ),
};
