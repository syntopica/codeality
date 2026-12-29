export type RuleOptions = {
  rowMisaligned: { tolerance: number; minRows: number }
  controlInset: { minInset: number }
  controlRowRagged: { tolerance: number; maxGap: number }
  edgeMisaligned: { tolerance: number; maxOffset: number }
  contentWidth: { minRatio: number; minViewport: number }
  palette: { maxDeltaE: number }
  slowRequest: { maxMs: number }
  tableWithoutControls: { maxRows: number }
  zIndexSprawl: { maxLayers: number; ceiling: number }
}
