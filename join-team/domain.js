// Never treat a deploy preview, branch, query parameter or lookalike as production.
export const production = location.origin === 'https://theaiagencybuilder.com';
