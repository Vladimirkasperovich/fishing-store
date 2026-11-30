import { TokenPair } from "../../session/types/token-pair.types.js";
import { UserPublic } from "../../user/types/user-public.types.js";

export interface AuthServiceResponse extends TokenPair {
  user: UserPublic;
}
