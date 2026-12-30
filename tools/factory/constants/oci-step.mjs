export const OCI_STEP = {
  process: { env: ['PATH=/usr/bin'], args: ['pnpm', 'install'] },
  mounts: [{ destination: '/proc', type: 'proc', source: 'proc' }],
};
