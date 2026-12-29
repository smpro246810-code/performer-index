export type SceneTagOption = { category: string; value: string };

export function sceneTagFilterValue(category: string, value: string): string {
  return `${category}::${value}`;
}
