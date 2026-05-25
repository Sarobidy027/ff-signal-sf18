// ============================================================
// ff-signal-sf1 — Connection Pool (CORRIGÉ)
// ============================================================

import { BaseProvider } from '../data/market_providers/base_provider';
import { createAllProviders } from '../data/market_providers/provider_factory';
import { Config } from '../core/config_loader';
import { logger } from '../utils/logger';

export class ConnectionPool {
  private providers: Map < string, BaseProvider > ;
  private config: Config;
  private connectionStatus: Map < string, boolean > ;
  
  constructor(config: Config) {
    this.config = config;
    this.providers = createAllProviders(config);
    this.connectionStatus = new Map();
    
    for (const [name] of this.providers) {
      this.connectionStatus.set(name, false);
    }
  }
  
  async connectAll(): Promise < void > {
    logger.info('🔌 Connexion aux providers...');
    
    const promises: Promise < void > [] = [];
    
    for (const [name, provider] of this.providers) {
      promises.push(
        provider.connect().then(() => {
          this.connectionStatus.set(name, true);
          logger.info(`✅ ${name} connecté`);
        }).catch((err) => {
          logger.error(`❌ ${name} échec connexion: ${err.message}`);
          this.connectionStatus.set(name, false);
        })
      );
    }
    
    await Promise.allSettled(promises);
    
    const connected = this.getActiveProviders();
    logger.info(`📊 Providers connectés: ${connected.length}/3 (${connected.join(', ') || 'aucun'})`);
  }
  
  async closeAll(): Promise < void > {
    for (const [name, provider] of this.providers) {
      try {
        provider.close();
      } catch {}
      this.connectionStatus.set(name, false);
    }
  }
  
  getProvider(name: string): BaseProvider | undefined {
    return this.providers.get(name);
  }
  
  getStatus(): Map < string, boolean > {
    return new Map(this.connectionStatus);
  }
  
  isAllConnected(): boolean {
    return Array.from(this.connectionStatus.values()).every((v) => v);
  }
  
  getActiveProviders(): string[] {
    return Array.from(this.connectionStatus.entries())
      .filter(([_, connected]) => connected)
      .map(([name]) => name);
  }
}