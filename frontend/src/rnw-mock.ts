import React from "react";

export const ScrollView = React.forwardRef((props: any, ref: any) =>
  React.createElement("div", { ...props, ref, "data-testid": "mock-scrollview" })
);

export default {
  ScrollView,
};
