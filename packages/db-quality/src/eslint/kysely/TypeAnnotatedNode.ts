/** A cast node, seen through the fields estree's types do not know. */
export type TypeAnnotatedNode = {
  type: string
  typeAnnotation?: { typeName?: { name?: string } }
}
