export interface IUserData {
    name: string;
    email: string;
    password: string;
    role?: string
}

export interface ILoginData {
    email:string;
    password:string
}