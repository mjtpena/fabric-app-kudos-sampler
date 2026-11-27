import type { DemoScript } from '@x10/shared/demo';

export const script: DemoScript = {
  title: 'Kudos Sampler: Peer Recognition & Who Goes Unseen',
  persona: 'lead-1',
  scenes: [
    {
      id: 'hook',
      say: [
        'Peer recognition tools usually reward the loudest voices while quiet and remote colleagues go months without a thank-you.',
        'Kudos Sampler stitches every thank-you across a stretched linen embroidery hoop so the whole pattern is visible at a glance.',
      ],
      async run(h) {
        await h.goto('/', 'lead-1');
        await h.pause(1800);
      },
    },
    {
      id: 'today-unseen',
      say: [
        'Today immediately highlights six colleagues who have gone forty-five days or more without recognition.',
        'Clicking the alert switches to the Unseen gap lens and highlights the pale unsewn margin along the hoop rim.',
      ],
      async run(h) {
        await h.click(h.page.getByRole('button', { name: /unseen for 45\+ days/i }));
        await h.pause(2000);
      },
    },
    {
      id: 'reciprocity-lens',
      say: [
        'Switching to Reciprocity surfaces braided double-strand knots where pairs have traded three or more kudos each way in sixty days.',
        'And the View as switch shifts Today between personal colleague highlights and People lead nudges.',
      ],
      async run(h) {
        await h.click(h.page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Reciprocity/i }));
        await h.pause(1400);
        await h.click(h.page.getByRole('radiogroup', { name: 'View as' }).getByRole('radio', { name: /People lead/i }));
        await h.pause(1400);
      },
    },
    {
      id: 'tension',
      say: [
        'Tension calculates the exact sixty-day Gini coefficient across all forty active colleagues, zeros included.',
        'It also tracks cross-team reach, flagging Field as inward-looking below the forty-percent cross-team target.',
      ],
      async run(h) {
        await h.goto('/tension');
        await h.pause(2000);
      },
    },
    {
      id: 'shuttle',
      say: [
        'In Shuttle, everyone gets five kudos per calendar month and at most two to any single colleague.',
        'Sending a thank-you stitches it immediately and offers a ten-minute undo window before it locks.',
      ],
      async run(h) {
        await h.goto('/shuttle', 'col-3');
        await h.select(h.page.getByLabel('Colleague'), 'Maya Chen (Design)');
        await h.fill(h.page.getByLabel('Thank-you note'), 'Crisp accessibility fixes on the mobile navigation bar.');
        await h.click(h.page.getByRole('button', { name: 'Send kudo' }));
        await h.pause(2000);
      },
    },
    {
      id: 'nudges',
      say: [
        'Tap on the shoulder ranks unseen colleagues past thirty days of tenure so leads can prompt thoughtful, specific recognition.',
      ],
      async run(h) {
        await h.goto('/nudges', 'lead-1');
        await h.pause(1800);
      },
    },
    {
      id: 'close',
      say: [
        'Built on Microsoft Fabric Apps, Kudos Sampler turns invisible recognition blind spots into a calm, honest picture of the whole team.',
      ],
      async run(h) {
        await h.goto('/');
        await h.pause(1800);
      },
    },
  ],
};
