export function mount(body,{poses,connectPoses}) {
  return connectPoses(body,poses,{'.board':['transform']});
}
