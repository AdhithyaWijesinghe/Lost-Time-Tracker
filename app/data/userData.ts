
export const weeklyActivity = {
  productive: [3.5, 4.2, 2.8, 4.5, 3.8, 2.0, 4.0],
  screen: [6.2, 5.8, 7.5, 5.2, 6.0, 8.5, 5.0],
  labels: ["M", "T", "W", "T", "F", "S", "S"],
};

export const monthlyActivity = {
  productive: [25, 32, 28, 30],
  screen: [45, 42, 50, 48],
  labels: ["W1", "W2", "W3", "W4"],
};

export const getUserTodayStats = () => {
  // In a real app, this would get today's data. 
  // For this mock, we'll take the last index of weeklyActivity.
  const lastIndex = weeklyActivity.productive.length - 1;
  const productiveTime = weeklyActivity.productive[lastIndex];
  const screenTime = weeklyActivity.screen[lastIndex];
  const unproductiveTime = Math.max(0, 24 - (productiveTime + screenTime));
  return {
    productiveTime,
    screenTime,
    unproductiveTime,
  };
};

export const userData = {
  name: "Alex Johnson",
  email: "alex@email.com",
  streak: 7,
  level: 5,
  badges: 3,
};
