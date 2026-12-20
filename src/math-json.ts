/** The small MathJSON subset produced by this first vertical slice. */
export type MathJsonExpression =
  | number
  | string
  | { str: string }
  | [string, ...MathJsonExpression[]];

export type MathJsonCall = [string, ...MathJsonExpression[]];

export function isMathJsonCall(
  value: MathJsonExpression,
): value is MathJsonCall {
  return Array.isArray(value);
}
