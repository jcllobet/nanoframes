export function mount(body,{poses,connectPoses}) {
  return connectPoses(body,poses,{
    '.count':['clipPath'],
    '.symbol':['transform'],
    '.explanation':['opacity','filter']
  });
}
