export interface GestureAction { kind: string; label: string; to?: string }
export interface GestureChoices { positive?: GestureAction | null; negative?: GestureAction | null }
export function animateNavigation(surface: HTMLElement | null, direction?: number): void
export function installGesture(options: {
  surface: () => HTMLElement | null
  choose: (touch: { x: number; y: number; width: number; target: EventTarget | null }) => GestureChoices | null
  commit: (action: GestureAction, direction: number) => void
}): () => void
