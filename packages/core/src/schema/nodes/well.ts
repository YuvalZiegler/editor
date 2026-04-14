import dedent from 'dedent'
import { z } from 'zod'
import { BaseNode, nodeType, objectId } from '../base'

export const WellNode = BaseNode.extend({
  id: objectId('well'),
  type: nodeType('well'),
  // Polygon boundary - array of [x, z] coordinates defining the well opening
  polygon: z.array(z.tuple([z.number(), z.number()])),
  // Depth of the well shaft in meters (extends downward)
  depth: z.number().default(3.0),
  // Wall thickness of the well shaft
  wallThickness: z.number().default(0.1),
}).describe(
  dedent`
  Well node - used to represent a vertical shaft/well opening in the building
  - polygon: array of [x, z] points defining the well boundary
  - depth: depth of the well shaft in meters
  - wallThickness: thickness of the well walls in meters
  `,
)

export type WellNode = z.infer<typeof WellNode>
