/* Everything that sets the two sample pages apart. */
const midnight = { paper: 'midnight', stock: { shine: 1.25, tint: '#ffffff', glow: .46 }, back: { ink: '#E4BC6E', mid: '#14213F', edge: '#070F20' } };
const ivory = { paper: 'ivory', stock: { shine: .55, tint: '#dcd9d2', glow: .36 }, back: { ink: '#8A5717', mid: '#FBF4E6', edge: '#F0E3CB' } };

export const LOOKS = {
  5: {
    ...midnight, tortoise: 'tortoise-galaxy', tortoiseRatio: 1.4317,
    box: { name: 'galaxy', top: 'box-galaxy-top', front: 'box-galaxy-front', board: '#17151A', line: '#C79A52' },
    shred: ['#C4202F', '#E2A93F', '#2F62C9', '#F0DDB8', '#E8702E', '#1E9C97', '#D9597B'],
  },
  6: {
    ...ivory, tortoise: 'tortoise-ivory', tortoiseRatio: 1.4525,
    box: { name: 'ivory', top: 'box-top', front: 'box-front', foil: true, board: '#EBDCC2' },
    shred: ['#B01E2C', '#DDA23A', '#F0C3BD', '#F8EDD6', '#2F4C86', '#7FA088', '#E58A52'],
  },
};
