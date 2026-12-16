import { expect, it } from 'vitest'
import { gateCopy } from './copy'

it('limits the Gate to the approved public copy', () => {
  expect(gateCopy).toEqual({
    title: 'Rani ki Vav',
    subtitle: "A descent into the Queen's Stepwell.",
    hint: 'Best with sound. Scroll to descend.',
    note: 'A stylized 3D reconstruction. Depths are illustrative.',
    descend: 'Descend',
    preparing: 'Preparing the descent…',
  })
})
