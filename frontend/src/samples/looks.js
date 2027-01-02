/* Everything that sets the two sample pages apart. */
const midnight = { paper: 'midnight', stock: { shine: 1.25, tint: '#ffffff', glow: .46 }, back: { ink: '#E4BC6E', mid: '#14213F', edge: '#070F20' } };
const ivory = { paper: 'ivory', stock: { shine: .55, tint: '#dcd9d2', glow: .36 }, back: { ink: '#8A5717', mid: '#FBF4E6', edge: '#F0E3CB' } };

export const LOOKS = {
  5: {
    ...midnight, tortoise: 'tortoise-galaxy', tortoiseRatio: 1.4317,
    box: { name: 'galaxy', top: 'box-galaxy-top', front: 'box-galaxy-front', board: '#17151A', line: '#C79A52' },
    shred: ['#14213F', '#1D2E57', '#0C1530', '#C79A52', '#9A1A28'],
  },
  6: {
    ...ivory, tortoise: 'tortoise-ivory', tortoiseRatio: 1.4525,
    box: { name: 'ivory', top: 'box-top', front: 'box-front', foil: true, board: '#EBDCC2' },
    shred: ['#F3E6CB', '#EBD6B0', '#F7EEDC', '#D9B98A', '#9A1A28'],
  },
};
