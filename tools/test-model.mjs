import {readFileSync} from 'node:fs';
import model from '../app/model.json' with {type:'json'};

const source = readFileSync(new URL('../app/App.tsx', import.meta.url), 'utf8');
const requiredExpression = 'model.model_parameters.intercept+model.features.reduce((sum,name,i)=>sum+((values[name]-(model.preprocessing.means[i] as number))/(model.preprocessing.scales[i] as number))*(model.model_parameters.weights[i] as number),0)';
if (!source.includes(requiredExpression)) {
  throw new Error('The playground probability expression differs from the expected model.json computation.');
}
if (!source.includes('const threshold = model.decision_policy.threshold;')) {
  throw new Error('The playground threshold is not read from model.json.');
}

const profiles = {
  'Routine transfer (hypothetical)': {event_receiving_block:3,event_block_map_updated:3,event_packetresponder_terminating:3,event_block_received:3,event_block_file_deletion:2,event_delete:2,event_allocateBlock:1,event_block_served:1,event_block_serving_exception:1},
  'Deletion activity (hypothetical)': {event_receiving_block:3,event_block_map_updated:3,event_packetresponder_terminating:3,event_block_received:3,event_block_file_deletion:4,event_delete:4,event_allocateBlock:1,event_block_served:1,event_block_serving_exception:1},
  'Exception-heavy trace (hypothetical)': {event_receiving_block:3,event_block_map_updated:3,event_packetresponder_terminating:3,event_block_received:3,event_block_file_deletion:2,event_delete:2,event_allocateBlock:1,event_block_served:1,event_block_serving_exception:2,event_writeblock_exception:1,event_empty_packet_received:1,event_block_receiver_exception:1,event_packetresponder_exception:1,event_replication_timeout:1,event_block_transfer_failed:1},
};
function playgroundProbability(values) {
  const complete = Object.fromEntries(model.features.map(name => [name, values[name] ?? 0]));
  const z = model.model_parameters.intercept + model.features.reduce((sum, name, i) => sum + ((complete[name] - model.preprocessing.means[i]) / model.preprocessing.scales[i]) * model.model_parameters.weights[i], 0);
  return z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z));
}
for (const [name, values] of Object.entries(profiles)) {
  const p = playgroundProbability(values);
  if (!Number.isFinite(p) || p < 0 || p > 1) throw new Error(`${name}: invalid probability ${p}`);
  console.log(`${name}: ${(p * 100).toFixed(8)}% (${p >= model.decision_policy.threshold ? 'Anomaly' : 'Normal'})`);
}
console.log(`Threshold: ${model.decision_policy.threshold}`);
console.log('PASS: playground expression and threshold reference model.json; profile outputs are finite probabilities.');
