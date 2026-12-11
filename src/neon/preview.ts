export const fiveStagePreview = import.meta.env?.DEV && new URLSearchParams(globalThis.location?.search).get('preview') === '5';
export const previewStageCount = 5;
