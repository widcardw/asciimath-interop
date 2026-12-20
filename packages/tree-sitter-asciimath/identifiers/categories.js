// Automatically generated, please do not change this file!

const logic_symbols = [
  'if', 'otherwise', 'else', 'and', 'or', 'not', 'forall_symbol', 'exists_symbol', 'bot', 'top', 'vdash', 'models', 'implies', 'iff', 'not_implies', 'tilde_gt', 'dash_gt', 'not_dash_gt', 'lt_dash', 'not_lt_dash', 'lt_dash_gt', 'n_left_right_arrow', 'long_left_arrow', 'not_iff', 'long_left_dbl_arrow', 'long_right_dbl_arrow', 'uparrow', 'downarrow', 'rightarrowtail', 'twoheadrightarrow', 'mapsto', 'curvArrLt', 'curvArrRt', 'circArrLt', 'circArrRt'
];

const greek_letters = [
  'alpha', 'beta', 'gamma', 'delta', 'epsilon', 'varepsilon', 'zeta', 'eta', 'theta', 'iota', 'kappa', 'lambda', 'mu', 'nu', 'xi', 'omicron', 'pi', 'rho', 'sigma', 'tau', 'upsilon', 'phi', 'varphi', 'chi', 'psi', 'omega', 'Alpha', 'Beta', 'Gamma', 'Delta', 'Epsilon', 'Zeta', 'Eta', 'Theta', 'Iota', 'Kappa', 'Lambda', 'Mu', 'Nu', 'Xi', 'Omicron', 'Pi', 'Rho', 'Sigma', 'Tau', 'Upsilon', 'Phi', 'varPhi', 'Chi', 'Psi', 'Omega'
];

const math_constants = [
  'sum', 'prod', 'infty', 'hbar', 'ell', 'Re', 'Im', 'aleph', 'nabla', 'partial', 'emptyset', 'varnothing', 'grad', 'CC', 'NN', 'RR', 'QQ', 'ZZ', 'int', 'iint', 'iiint', 'oint', 'oiint', 'oiiint', 'lim', 'sin', 'cos', 'tan', 'sinh', 'cosh', 'tanh', 'cot', 'sec', 'csc', 'arcsin', 'arccos', 'arctan', 'coth', 'sech', 'csch', 'exp', 'log', 'ln', 'det', 'dim', 'gcd', 'lcm', 'min', 'max', 'Sup', 'inf', 'mod', 'sgn', 'arg', 'Arg', 'dx', 'dy', 'dz', 'dt'
];

const set_operators = [
  'union', 'bigUnion', 'intersect', 'bigIntersect', 'conjunction', 'bigConjunction', 'disjunction', 'bigDisjunction', 'propto', 'complement', 'in', 'not_in', 'subset', 'supset', 'sub_eq', 'sup_eq', 'n_sub_eq', 'n_sup_eq', 'subne', 'supne', 'lhd', 'rhd', 'normal', 'rnormal'
];

const right_associative_operators = [
  'plus', 'minus'
];

const math_operators = [
  'cdot', 'times', 'equals', 'lt', 'gt', 'le', 'ge', 'ne', 'cong', 'approx', 'equiv', 'pm', 'mp', 'sim', 'star', 'ast', 'slash', 'backslash', 'setminus', 'ltimes', 'rtimes', 'bowtie', 'div', 'circ', 'oplus', 'otimes', 'odot', 'll', 'gg', 'prec_than', 'prec_than_eq', 'succ_than', 'succ_than_eq', 'coloneqq', 'eqqcolon', 'choose', 'prime', 'dblprime', 'triprime', 'amp', 'dblamp', 'vbar', 'Vert', 'n_Vert', 'S_eq', 'S_tilde', 'n_equiv', 'n_divisable', 'chem_o1', 'chem_o2', 'chem_o3', 'chem_o4', 'chem_o5', 'chem_o6', 'chem_Ksp', 'chem_Ka1', 'chem_Ka2', 'chem_Ka3', 'chem_Ka', 'chem_Kb', 'chem_Kh1', 'chem_Kh2', 'chem_Kh3', 'chem_Kh', 'chem_Kw', 'chem_pH', 'chem_pOH', 'chem_cyc'
];

const ascii_escape = [
  'ascii_hash', 'ascii_and', 'ascii_percent', 'ascii_at', 'ascii_underline', 'ascii_caret', 'ascii_dollar', 'ascii_space', 'ascii_comma_space', 'ascii_semi_space', 'ascii_colon_space', 'ascii_exclaim_space'
];

const misc_symbols = [
  'ldots', 'cdots', 'ddots', 'quad', 'qquad', 'diamond', 'Lap', 'square', 'vdots', 'therefore', 'because', 'angle', 'triangle'
];

const left_bracket = [
  'lparen', 'lbracket', 'lbrace', 'lfloor', 'langle', 'ltransparent', 'lceil'
];

const right_bracket = [
  'rparen', 'rbracket', 'rbrace', 'rfloor', 'rangle', 'rtransparent', 'rceil'
];

const unary_symbols = [
  'sqrt', 'mbox', 'cancel', 'hat', 'widehat', 'tilde', 'widetilde', 'overline', 'underline', 'abs', 'norm', 'floor', 'ceil', 'arc', 'vec', 'Vec', 'Aec', 'bar', 'dot', 'ddot', 'underbrace', 'overbrace', 'bb', 'bbb', 'cc', 'tt', 'fr', 'sf', 'scr', 'bm', 'rm', 'frak', 'italic', 'limits', 'tiny', 'small', 'large', 'huge'
];

const factorial_symbols = [
  'factorial', 'double_factorial'
];

const separator_symbols = [
  'comma', 'semi', 'colon'
];

const binary_symbols = [
  'root', 'frac', 'stackrel', 'atop', 'over'
];

const binary_mid_symbols = [
  'slash_div'
];

const differential_symbols = [
  'dd', 'pp'
];

const big_equal_symbols = [
  'long_equal', 'x_right_arrow'
];

const unary_frozen_symbols = [
  'text', 'tex', 'op', 'hspace', 'chemistry'
];

module.exports = {
  logic_symbols,
  greek_letters,
  math_constants,
  set_operators,
  right_associative_operators,
  math_operators,
  ascii_escape,
  misc_symbols,
  left_bracket,
  right_bracket,
  unary_symbols,
  factorial_symbols,
  separator_symbols,
  binary_symbols,
  binary_mid_symbols,
  differential_symbols,
  big_equal_symbols,
  unary_frozen_symbols
};