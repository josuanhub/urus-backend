'use strict';

const { createHash, randomBytes } = require('node:crypto');

const token = () => randomBytes(32).toString('base64url');
const digest = value => createHash('sha256').update(value).digest('hex');
const singleLine = input => String(input || '').replace(/[\r\n]+/g, ' ').trim();
const senderAddress = input => singleLine(input).match(/<([^<>]+)>$|^([^<>\s]+)$/)?.slice(1).find(Boolean);

function readConfig(env, base) {
  const mode = env.REVEAL_CAPTURE_MODE || 'mock';
  const from = singleLine(env.REVEAL_FROM || env.EMAIL_FROM || env.SMTP_USER || (mode === 'mock' ? 'URUS <demo@urus.example>' : ''));
  const address = singleLine(env.REVEAL_POSTAL_ADDRESS || (mode === 'mock' ? 'Simulated postal address' : ''));
  const port = Number(env.SMTP_PORT || 587);
  const limit = Number(env.REVEAL_CAPTURE_DAILY_LIMIT || 10);
  const valid = base && Number.isInteger(limit) && limit >= 1 && limit <= 25 &&
    (mode === 'mock' || (mode === 'smtp' && env.SMTP_HOST &&
      Number.isInteger(port) && port >= 1 && port <= 65535 && env.SMTP_USER && env.SMTP_PASS &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderAddress(from) || '') && address));
  return { mode, from, address, port, limit, base, enabled: Boolean(valid) };
}

function makeDelivery(config, env) {
  if (config.mode === 'mock') return async () => ({ id: 'simulated', simulated: true });
  const transport = require('nodemailer').createTransport({
    host: env.SMTP_HOST, port: config.port, secure: config.port === 465, requireTLS: config.port !== 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000,
    disableFileAccess: true, disableUrlAccess: true
  });
  return async message => {
    const result = await transport.sendMail(message);
    if (!result.accepted?.length) throw Error('smtp_not_accepted');
    return { id: String(result.messageId || '').slice(0, 250), simulated: false };
  };
}

function compose(job, config, inviteToken, unsubscribeToken) {
  const business = singleLine(job.name);
  const root = config.base + '/v1/os-brain/reveal/capture';
  const invite = root + '/invite/' + inviteToken;
  const unsubscribe = root + '/unsubscribe/' + unsubscribeToken;
  const offer = job.workspace_mode === 'mock'
    ? 'This is a demo with simulated account matches and a 25-match trial limit.'
    : 'The free trial includes up to 25 matched visits. Results depend on match availability.';
  return {
    from: config.from,
    to: job.email,
    subject: 'URUS Reveal trial for ' + business.slice(0, 90),
    text: [
      `Hi ${business} team,`,
      'I’m reaching out from URUS. Reveal shows which companies may be associated with visits to your website.',
      offer,
      `View your trial and installation code: ${invite}`,
      'Commercial advertisement from URUS.',
      config.address,
      `Unsubscribe from URUS Reveal: ${unsubscribe}`
    ].join('\n\n'),
    headers: { 'List-Unsubscribe': '<' + unsubscribe + '>' }
  };
}

module.exports = { readConfig, makeDelivery, compose, token, digest };
