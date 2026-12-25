export interface UserSpec {
  name?: string;
  displayName?: string;
  avatar?: string;
  bio?: string;
  email?: string;
}

const ANONYMOUS_NAMES = new Set(["anonymoususer", "anonymous"]);

// 未登录时接口可能返回匿名用户（anonymousUser）而不是 401，需要按未登录处理
export function isAnonymousUser(metaName: string | undefined, spec: UserSpec): boolean {
  const names = [metaName, spec.name, spec.displayName].filter(
    (value): value is string => typeof value === "string",
  );
  return names.some((value) => ANONYMOUS_NAMES.has(value.trim().toLowerCase()));
}

/** 获取当前登录用户，未登录或接口不可用时返回 null */
export async function getCurrentUser(
  api = "/apis/api.console.halo.run/v1alpha1/users/-",
): Promise<UserSpec | null> {
  try {
    const response = await fetch(api, {
      cache: "no-store",
      headers: { Accept: "application/json", "Cache-Control": "no-cache" },
      credentials: "same-origin",
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      user?: { metadata?: { name?: string }; spec?: UserSpec };
      metadata?: { name?: string };
      spec?: UserSpec;
    };
    const spec = payload.user?.spec ?? payload.spec;
    if (!spec || isAnonymousUser(payload.user?.metadata?.name ?? payload.metadata?.name, spec)) {
      return null;
    }
    return spec;
  } catch {
    return null;
  }
}
