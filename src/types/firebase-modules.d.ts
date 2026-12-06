declare module 'firebase/database' {
  export interface DataSnapshot {
    exists(): boolean;
    val(): any;
    key: string | null;
  }
  export type DatabaseReference = any;
  export function getDatabase(app?: any): any;
  export function ref(db: any, path?: string): DatabaseReference;
  export function get(ref: DatabaseReference): Promise<DataSnapshot>;
  export function set(ref: DatabaseReference, value: any): Promise<void>;
  export function update(ref: DatabaseReference, values: Record<string, any>): Promise<void>;
  export function remove(ref: DatabaseReference): Promise<void>;
  export function push(ref: DatabaseReference, value?: any): DatabaseReference;
  export function serverTimestamp(): any;
  export function query(ref: DatabaseReference, ...constraints: any[]): DatabaseReference;
  export function orderByChild(path: string): any;
  export function equalTo(value: any): any;
  export function onValue(ref: DatabaseReference, cb: (snapshot: DataSnapshot) => void): () => void;
  export function runTransaction(
    ref: DatabaseReference,
    transactionUpdate: (currentData: any) => any,
    applyLocally?: boolean
  ): Promise<{ committed: boolean; snapshot: DataSnapshot }>;
}

declare module 'firebase/auth' {
  export interface User {
    uid: string;
    email: string | null;
    displayName: string | null;
  }
  export class GoogleAuthProvider {
    setCustomParameters(params: Record<string, string>): void;
  }
  export function getAuth(app?: any): any;
  export function onAuthStateChanged(auth: any, cb: (user: User | null) => void): () => void;
  export function signInWithPopup(auth: any, provider: any): Promise<{ user: User }>;
  export function signInWithEmailAndPassword(auth: any, email: string, password: string): Promise<{ user: User }>;
  export function signOut(auth: any): Promise<void>;
}

declare module 'firebase/app' {
  export function initializeApp(config: Record<string, any>): any;
  export function getApps(): any[];
  export function getApp(): any;
}
