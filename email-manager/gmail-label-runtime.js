'use strict';

function normalizeLabelName(value) {
  return String(value ?? '').trim().toLowerCase();
}

function toLabelIdMap(labels) {
  const map = new Map();
  for (const label of Array.isArray(labels) ? labels : []) {
    const name = normalizeLabelName(label?.name);
    const id = String(label?.id ?? '').trim();
    if (name && id) {
      map.set(name, id);
    }
  }
  return map;
}

function buildGmailModifyRequest(labelCommands, existingLabels) {
  const commands = Array.isArray(labelCommands) ? labelCommands : [];
  const labelIdMap = toLabelIdMap(existingLabels);
  const addLabelIds = new Set();
  const removeLabelIds = new Set();
  const missingLabels = new Set();

  for (const command of commands) {
    if (String(command?.provider ?? 'gmail') !== 'gmail') {
      continue;
    }

    const action = String(command?.action ?? '').trim().toLowerCase();
    const labelNameRaw = String(command?.labelName ?? '').trim();
    const labelName = normalizeLabelName(labelNameRaw);
    const labelId = labelIdMap.get(labelName);

    if (!action || !labelNameRaw) {
      continue;
    }

    if (!labelId) {
      missingLabels.add(labelNameRaw);
      continue;
    }

    if (action === 'add') {
      addLabelIds.add(labelId);
    } else if (action === 'remove') {
      removeLabelIds.add(labelId);
    }
  }

  return {
    addLabelIds: [...addLabelIds],
    removeLabelIds: [...removeLabelIds],
    missingLabels: [...missingLabels],
  };
}

function needsModifyCall(modifyRequest) {
  return (modifyRequest?.addLabelIds?.length ?? 0) > 0 || (modifyRequest?.removeLabelIds?.length ?? 0) > 0;
}

module.exports = {
  buildGmailModifyRequest,
  needsModifyCall,
};
