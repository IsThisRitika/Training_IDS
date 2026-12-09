
import { Button as ShadcnButton } from "./ui/button";

function Button({ children, ...props }) {
  return (
    <ShadcnButton {...props}>
      {children}
    </ShadcnButton>
  );
}

export default Button;
