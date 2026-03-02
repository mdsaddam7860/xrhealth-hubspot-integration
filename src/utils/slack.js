import axios from "axios";

// async function sendSlackError(errorTitle, error, payloadObj = {}) {
//   try {
//     const slackWebhookURL = process.env.SLACK_WEBHOOK_URL;

//     const status = error?.response?.status || "N/A";
//     const reason = error?.response?.data || "No response data";
//     const stack = error?.stack || "No stack trace";

//     await axios.post(slackWebhookURL, {
//       blocks: [
//         {
//           type: "header",
//           text: {
//             type: "plain_text",
//             text: "🚨 Webhook Error Alert",
//           },
//         },
//         {
//           type: "section",
//           text: {
//             type: "mrkdwn",
//             text: `*${errorTitle}*`,
//           },
//         },
//         {
//           type: "section",
//           text: {
//             type: "mrkdwn",
//             text: `*Message:* ${error.message}`,
//           },
//         },
//         {
//           type: "section",
//           text: {
//             type: "mrkdwn",
//             text: `*HTTP Status:* ${status}`,
//           },
//         },
//         {
//           type: "section",
//           text: {
//             type: "mrkdwn",
//             text: `*API Response:*\n\`\`\`${JSON.stringify(
//               reason,
//               null,
//               2
//             )}\`\`\``,
//           },
//         },
//         {
//           type: "section",
//           text: {
//             type: "mrkdwn",
//             text: `*Payload We Sent:*\n\`\`\`${JSON.stringify(
//               payloadObj,
//               null,
//               2
//             )}\`\`\``,
//           },
//         },
//         {
//           type: "section",
//           text: {
//             type: "mrkdwn",
//             text: `*Stack Trace:*\n\`\`\`${stack}\`\`\``,
//           },
//         },
//       ],
//     });
//   } catch (err) {
//     console.error("Slack error:", err.message);
//   }
// }

// async function sendSlackError(errorTitle, error, payloadObj = {}) {
//   try {
//     const slackWebhookURL = process.env.SLACK_WEBHOOK_URL;

//     const status = error?.response?.status || "N/A";
//     const reason = error?.response?.data || "No response data";
//     const message = error?.message || "No message";
//     const stack = error?.stack || "No stack trace";

//     await axios.post(slackWebhookURL, {
//       blocks: [
//         {
//           type: "header",
//           text: {
//             type: "plain_text",
//             text: "🚨 Webhook Error Alert",
//           },
//         },
//         {
//           type: "section",
//           text: {
//             type: "mrkdwn",
//             text: `*${errorTitle}*`,
//           },
//         },
//         {
//           type: "section",
//           text: {
//             type: "mrkdwn",
//             text: `*Message:* ${message}`,
//           },
//         },
//         {
//           type: "section",
//           text: {
//             type: "mrkdwn",
//             text: `*HTTP Status:* ${status}`,
//           },
//         },
//         {
//           type: "section",
//           text: {
//             type: "mrkdwn",
//             text: `*API Response:*\n\`\`\`${JSON.stringify(
//               reason,
//               null,
//               2
//             )}\`\`\``,
//           },
//         },
//         {
//           type: "section",
//           text: {
//             type: "mrkdwn",
//             text: `*Payload We Sent:*\n\`\`\`${JSON.stringify(
//               payloadObj,
//               null,
//               2
//             )}\`\`\``,
//           },
//         },
//         // {
//         //   type: "section",
//         //   text: {
//         //     type: "mrkdwn",
//         //     text: `*Stack Trace:*\n\`\`\`${stack}\`\`\``,
//         //   },
//         // },
//       ],
//     });
//   } catch (err) {
//     console.error("Slack error:", err.message);
//   }
// }

async function sendSlackError(errorTitle, error, payloadObj = {}) {
  // Only send in production
  // const header = "Webhook Error Alert (PROD)";
  // const header = "Webhook Error Alert (STAGE)";
  const header = "Webhook Error Alert";

  try {
    const slackWebhookURL = process.env.SLACK_WEBHOOK_URL;

    const reason = error?.response?.data?.[0]?.Message || "No response data";

    const slimPayload = {
      firstName: payloadObj.General?.Name?.FirstName,
      lastName: payloadObj.General?.Name?.LastName,
      Value: payloadObj.CustomFields?.[1]?.Value,
    };

    // ONE SINGLE CODE BLOCK, NOTHING ELSE
    const combinedText = `
*${header}*
\`\`\`
API Response:
${reason}

Payload We Sent:
${JSON.stringify(slimPayload, null, 2)}
\`\`\`
`;

    await axios.post(slackWebhookURL, {
      blocks: [
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: combinedText,
          },
        },
      ],
    });
  } catch (err) {
    console.error("Slack error:", err.message);
    return;
  }
}

export { sendSlackError };
