import { useState } from "react";
import Login from "./Login";
import SignUp from "./SignUp";

export default function LoginSignup() {
  const [signUp, setSignUp] = useState<boolean>(false);

  if (signUp) {
    return (
      <>
        <div>
          <a href="javascript:void(0)" onClick={() => setSignUp(false)}>Login</a>
          <p>SignUp</p>
        </div>
        <SignUp />
      </>
    );
  } else {
    return <>
      <div>
        <p>Login</p>
        <a href="javascript:void(0)" onClick={() => setSignUp(true)}>SignUp</a>
      </div>
      <Login />
    </>
  }
}
