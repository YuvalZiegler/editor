import { type WellNode, useRegistry } from '@pascal-app/core'
import { useRef } from 'react'
import type { Mesh } from 'three'
import { useNodeEvents } from '../../../hooks/use-node-events'

export const WellRenderer = ({ node }: { node: WellNode }) => {
  const ref = useRef<Mesh>(null!)

  useRegistry(node.id, 'well', ref)

  const handlers = useNodeEvents(node, 'well')

  return (
    <mesh castShadow receiveShadow ref={ref} {...handlers} visible={node.visible}>
      {/* WellSystem will replace this geometry in the next frame */}
      <boxGeometry args={[0, 0, 0]} />
      <meshStandardMaterial color="#8b7355" />
    </mesh>
  )
}
