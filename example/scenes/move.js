export function mount(body,{poses,props,connectPoses}) {
  return connectPoses(body,poses,props.tracks);
}
