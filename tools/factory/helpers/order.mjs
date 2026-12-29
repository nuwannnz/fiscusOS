export const findCircularStories = (dependencies) => {
  const remaining = new Map(dependencies);
  const isFree = ([, needed]) => needed.every((dependency) => !remaining.has(dependency));
  let free = [...remaining].filter(isFree);
  while (free.length > 0) {
    free.forEach(([story]) => remaining.delete(story));
    free = [...remaining].filter(isFree);
  }
  return [...remaining.keys()];
};

export const findNextStory = (dependencies, merged) =>
  [...dependencies].find(
    ([story, needed]) => !merged.has(story) && needed.every((dependency) => merged.has(dependency)),
  )?.[0];
