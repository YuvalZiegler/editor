import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { sceneRegistry } from '../../hooks/scene-registry/scene-registry'
import type { AnyNodeId, WellNode } from '../../schema'
import useScene from '../../store/use-scene'

export const WellSystem = () => {
  const dirtyNodes = useScene((state) => state.dirtyNodes)
  const clearDirty = useScene((state) => state.clearDirty)

  useFrame(() => {
    if (dirtyNodes.size === 0) return

    const nodes = useScene.getState().nodes

    dirtyNodes.forEach((id) => {
      const node = nodes[id]
      if (!node || node.type !== 'well') return

      const mesh = sceneRegistry.nodes.get(id) as THREE.Mesh
      if (mesh) {
        updateWellGeometry(node as WellNode, mesh)
        clearDirty(id as AnyNodeId)
      }
    })
  }, 1)

  return null
}

function updateWellGeometry(node: WellNode, mesh: THREE.Mesh) {
  const newGeo = generateWellGeometry(node)
  mesh.geometry.dispose()
  mesh.geometry = newGeo
}

export function generateWellGeometry(wellNode: WellNode): THREE.BufferGeometry {
  const polygon = wellNode.polygon
  const depth = wellNode.depth ?? 3.0
  const wallThickness = wellNode.wallThickness ?? 0.1

  if (polygon.length < 3) {
    return new THREE.BufferGeometry()
  }

  // Create outer shape from polygon (offset outward by wallThickness)
  const outerShape = new THREE.Shape()
  const outerPolygon = outsetPolygon(polygon, wallThickness)
  const outerFirst = outerPolygon[0]!
  outerShape.moveTo(outerFirst[0], -outerFirst[1])
  for (let i = 1; i < outerPolygon.length; i++) {
    const pt = outerPolygon[i]!
    outerShape.lineTo(pt[0], -pt[1])
  }
  outerShape.closePath()

  // Create inner hole (the actual opening) from the original polygon
  const holePath = new THREE.Path()
  const holeFirst = polygon[0]!
  holePath.moveTo(holeFirst[0], -holeFirst[1])
  for (let i = 1; i < polygon.length; i++) {
    const pt = polygon[i]!
    holePath.lineTo(pt[0], -pt[1])
  }
  holePath.closePath()
  outerShape.holes.push(holePath)

  // Extrude downward by depth
  const geometry = new THREE.ExtrudeGeometry(outerShape, {
    depth,
    bevelEnabled: false,
  })

  // Rotate so extrusion goes downward (Y axis)
  geometry.rotateX(-Math.PI / 2)
  // Move down so the top aligns with the level
  geometry.translate(0, -depth, 0)
  geometry.computeVertexNormals()

  return geometry
}

function outsetPolygon(polygon: Array<[number, number]>, amount: number): Array<[number, number]> {
  const n = polygon.length
  if (n < 3) return polygon

  let area2 = 0
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    area2 += polygon[i]![0] * polygon[j]![1] - polygon[j]![0] * polygon[i]![1]
  }
  const s = area2 >= 0 ? 1 : -1

  const offEdges: Array<[number, number, number, number]> = []
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const dx = polygon[j]![0] - polygon[i]![0]
    const dz = polygon[j]![1] - polygon[i]![1]
    const len = Math.sqrt(dx * dx + dz * dz)
    if (len < 1e-9) {
      offEdges.push([polygon[i]![0], polygon[i]![1], dx, dz])
      continue
    }
    const nx = ((s * dz) / len) * amount
    const nz = ((s * -dx) / len) * amount
    offEdges.push([polygon[i]![0] + nx, polygon[i]![1] + nz, dx, dz])
  }

  const result: Array<[number, number]> = []
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    const [ax, az, adx, adz] = offEdges[i]!
    const [bx, bz, bdx, bdz] = offEdges[j]!
    const denom = adx * bdz - adz * bdx
    if (Math.abs(denom) < 1e-9) {
      result.push([ax + adx, az + adz])
    } else {
      const t = ((bx - ax) * bdz - (bz - az) * bdx) / denom
      result.push([ax + t * adx, az + t * adz])
    }
  }

  return result
}
