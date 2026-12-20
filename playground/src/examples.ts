export interface PlaygroundExample {
  readonly label: string;
  readonly input: string;
}

export const DEFAULT_INPUT = 'sum_(n=1)^(+oo) 1/n^2 = pi^2/6';

export const EXAMPLES: readonly PlaygroundExample[] = [
  { label: '巴塞尔问题', input: DEFAULT_INPUT },
  { label: '二次公式', input: 'x = (-b +- sqrt(b^2 - 4ac)) / (2a)' },
  { label: '勾股定理', input: 'a^2 + b^2 = c^2' },
  { label: '定积分', input: 'int_0^1 x^2 dx = 1/3' },
  { label: '矩阵', input: '[[1, 2], [3, 4]]' },
  { label: '区间', input: '(a,b]={x in RR: a<x<=b}' },
  { label: '着色', input: 'color(red)(x^2) + color(blue)(y^2)' },
];
