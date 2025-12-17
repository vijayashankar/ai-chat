export const OLLAMA_DEFAULT_URL = "http://10.0.0.16:11434";

export interface OllamaModel {
  name: string;
  modified_at: string;
  size: number;
  digest: string;
  details: {
    format: string;
    family: string;
    families: string[] | null;
    parameter_size: string;
    quantization_level: string;
  };
}

export interface TagResponse {
  models: OllamaModel[];
}

export class OllamaClient {
  private customBaseUrl?: string;

  constructor(customBaseUrl?: string) {
    this.customBaseUrl = customBaseUrl;
  }

  get baseUrl() {
    return this.customBaseUrl || OLLAMA_DEFAULT_URL;
  }

  async getTags(): Promise<OllamaModel[]> {
    try {
      const res = await fetch(`${this.baseUrl}/api/tags`);
      if (!res.ok) throw new Error("Failed to fetch tags");
      const data: TagResponse = await res.json();
      return data.models;
    } catch (error) {
      console.error("Error fetching Ollama tags:", error);
      return [];
    }
  }
}

// Singleton instance for server-side usage if needed, though usually instanced per request or on client
export const ollama = new OllamaClient();
