/**
 * Fork: true when the image plane is sagittal or coronal (its normal is not mostly
 * head-foot), so a dropped reformat stack opens at its middle slice, not at the body's edge.
 */
export default function isReformatPlane(rowCosines?: number[], columnCosines?: number[]): boolean {
  if (rowCosines?.length !== 3 || columnCosines?.length !== 3) {
    return false;
  }
  const [a, b, c] = rowCosines.map(Number);
  const [d, e, f] = columnCosines.map(Number);
  const normal = [b * f - c * e, c * d - a * f, a * e - b * d].map(Math.abs);
  return normal[2] < Math.max(normal[0], normal[1]);
}
