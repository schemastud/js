// @schemastud/ui — the portable foundation UI primitives.
//
// The generic-UI half of the rehoming contract (rehome-components §4): a rehomed
// component depends on THESE statically instead of importing app-local `@/components/*`.
// Every primitive is skinned by semantic Tailwind tokens the host owns — zero hard-coded
// colors — so the host themes them by defining `--color-*` / `--stud-*`, never by forking.

export { cn } from './cn';

// Sort vocabulary shared with the DataTable headers (byte-for-byte twin of the copy in
// @schemastud/facets — see src/sort.ts for why it is copied, not imported).
export {
    parseSort,
    serializeSort,
    toggleSortKey,
    sortStateFor,
    type SortKey,
} from './sort';

export { Button, buttonVariants } from './button';
export { hitTargetFloor } from './hit-target';
export { Badge, badgeVariants } from './badge';
export { Switch } from './switch';
export {
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
} from './card';
export {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from './dialog';
export {
    Sheet,
    SheetClose,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetPortal,
    SheetTitle,
    SheetTrigger,
    type SheetSide,
} from './sheet';
export { Input } from './input';
export { Textarea } from './textarea';
export { Label } from './label';
export {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectSeparator,
    SelectTrigger,
    SelectValue,
    SimpleSelect,
    type SimpleSelectOption,
} from './select';
export { Popover, PopoverTrigger, PopoverContent } from './popover';
// The state-transition primitives `@schemastud/ui/motion.css` styles (owner-review 18).
export {
    ChangedCell,
    DetailSwap,
    MotionFaces,
    MotionRow,
    prefersReducedMotion,
    useFlip,
    type DetailSwapMotion,
    type MotionFace,
} from './motion';
export { SaveButton } from './save-button';
export { Separator } from './separator';
export { Skeleton } from './skeleton';
export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from './tooltip';
export { useIsMobile } from './use-mobile';
export { useScrollHint, scrollHintMask, type ScrollHint, type ScrollHintAxis } from './scroll-hint';
export {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupAction,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarInput,
    SidebarInset,
    SidebarMenu,
    SidebarMenuAction,
    SidebarMenuBadge,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSkeleton,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
    SidebarProvider,
    SidebarRail,
    SidebarSeparator,
    SidebarTrigger,
    useSidebar,
} from './sidebar';
export { DataTable, type ServerPagination, type DataTableSort } from './DataTable';
export { SidePanel, type SidePanelProps } from './side-panel';
export { ListState, ListSkeleton } from './list-state';
export { StatTile, type StatTileProps, type StatTone } from './stat-tile';
export {
    formatMoney,
    defaultMoneyFormat,
    type MoneyFormat,
    type MoneyOptions,
    type MoneyMode,
    type MoneyBasis,
} from './money';
export { MoneyFormatProvider, useMoneyFormat } from './money-context';
