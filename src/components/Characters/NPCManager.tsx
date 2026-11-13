import { NPC } from './NPC';
import { npcConfigs } from '@/data/npcConfig';

export function NPCManager() {
  return (
    <>
      {npcConfigs.map((config) => (
        <NPC key={config.id} config={config} />
      ))}
    </>
  );
}
