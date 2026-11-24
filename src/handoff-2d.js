function planar(matrix, name) {
  if (!matrix?.is2D || ![matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f].every(Number.isFinite)) {
    throw new Error(`handoff2D: ${name} must be a finite 2D DOMMatrix`);
  }
  return matrix;
}

/** Return the object's transform in a shared parent space at any nonnegative local frame.
 * from and to are pure frame-to-DOMMatrix functions in that space. offset places the object
 * in the giver's coordinates. The receiver must be invertible at contact. No DOM node moves
 * between parents; the author keeps control of paint order, opacity and occlusion.
 */
export function handoff2D({at, from, to, offset = new DOMMatrix()}) {
  if (!Number.isSafeInteger(at) || at < 0) throw new Error('handoff2D: expected a nonnegative contact frame');
  const grip = DOMMatrix.fromMatrix(planar(offset,'offset'));
  const receiver = planar(to(at),'receiver at contact');
  const inverse = receiver.inverse();
  if (!Number.isFinite(inverse.a)) throw new Error('handoff2D: receiver is not invertible at contact');
  const contact = planar(from(at),'giver at contact').multiply(grip);
  const receivedGrip = inverse.multiply(contact);
  return local => {
    if (!Number.isSafeInteger(local) || local < 0) throw new Error('handoff2D: expected a nonnegative local frame');
    if (local === at) return DOMMatrix.fromMatrix(contact);
    return local < at ? planar(from(local),'giver').multiply(grip) : planar(to(local),'receiver').multiply(receivedGrip);
  };
}
